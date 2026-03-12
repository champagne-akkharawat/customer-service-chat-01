# Aura Wellness Customer Service Chat

## Quick Start

```bash
docker compose up
```

This starts all 5 services:
- **postgres** (port 5432) — PostgreSQL 16
- **redis** (port 6379) — Redis 7
- **localstack** (port 4566) — SQS emulator
- **backend** (port 8080) — Go API server
- **frontend** (port 3000) — Next.js UI

## Demo credentials

After `docker compose up`, open http://localhost:3000 and log in with:

| Email | Password |
|---|---|
| alice@aura.test | password123 |
| bob@aura.test | password123 |

## Test inbound SQS message

To simulate a message arriving from a customer channel, post to LocalStack:

```bash
aws --endpoint-url=http://localhost:4566 sqs send-message \
  --queue-url http://localhost:4566/000000000000/aura-incoming \
  --message-body '{"customerId":"c1000000-0000-0000-0000-000000000001","channelId":1,"content":"Hello from LINE"}'
```

## Architecture

Single-server monolith: Go backend serves REST + WebSocket + runs an SQS consumer goroutine.

See `requirements/current/` for all design documents.

---

# Implementation Plan

## Context
Greenfield implementation of a customer-service chat inbox for Aura Wellness. Agents handle inbound LINE/IG/FB messages in a unified interface. All design decisions are finalized in `requirements/current/`. No code exists yet.

## Repository Layout
```
customer-service-chat-01/
  backend/          ← Go 1.24 module
  frontend/         ← Next.js 16 (pnpm)
  infra/
    postgres/
      init.sql      ← DDL run by Docker on cold start
    localstack/
      init-sqs.sh   ← creates aura-incoming + aura-outgoing queues
  docker-compose.yml
  .env.example
```

---

## Phase 1 — Infrastructure

**Goal:** `docker compose up` starts all 5 services healthy. No app code yet.

### Files
- `docker-compose.yml`
- `.env.example`
- `infra/postgres/init.sql` — full DDL (CREATE TABLE + CREATE INDEX for all 5 tables)
- `infra/localstack/init-sqs.sh` — `awslocal sqs create-queue` for both queues

### Services in Compose
| Service | Image | Port | Notes |
|---|---|---|---|
| `postgres` | postgres:16 | 5432 | mounts `infra/postgres/init.sql` → `/docker-entrypoint-initdb.d/` |
| `redis` | redis:7-alpine | 6379 | no persistence |
| `localstack` | localstack/localstack | 4566 | `SERVICES=sqs`; mounts init script to `/etc/localstack/init/ready.d/` |
| `backend` | build `./backend` | 8080 | depends on all 3 above; runs migrations at startup |
| `frontend` | build `./frontend` | 3000 | depends on backend |

### Schema (from `postgres_schema.md` — Option A)
- `agents(agent_id UUID PK, email UNIQUE, password_hash, full_name, short_name)`
- `channels(channel_id SERIAL PK, name, type CHECK IN ('LINE','IG','FB'))`
- `customers(customer_id UUID PK, full_name, short_name, phone, email, location)`
- `conversations(conversation_id UUID PK, status CHECK IN ('waiting','ongoing'), channel_id FK, customer_id FK, owner_agent_id FK nullable, created_at, updated_at)`
- `conversation_histories(message_id UUID PK, conversation_id FK, sender_type CHECK IN ('agent','customer'), sender_agent_id FK nullable, sender_name, sender_short_name, content, created_at)`
- Indexes: `conversations(status, owner_agent_id, channel_id, updated_at)`, `conversation_histories(conversation_id, created_at)`

---

## Phase 2 — Go Backend Foundation

**Goal:** Compilable binary; loads config; opens DB + Redis connections; bare HTTP listener.

### Files
- `backend/go.mod` — module `github.com/aura/cs-chat`, Go 1.24
- `backend/cmd/server/main.go`
- `backend/internal/config/config.go`
- `backend/internal/platform/db/db.go` — `pgxpool.New` + ping
- `backend/internal/platform/redis/redis.go` — `redis.NewClient` + ping
- `backend/Dockerfile` — multi-stage (`golang:1.24-alpine` builder → `alpine:3.21` runner)

### Key Dependencies (`go.mod`)
- `github.com/jackc/pgx/v5`
- `github.com/redis/go-redis/v9`
- `github.com/aws/aws-sdk-go-v2` + `/service/sqs`
- `github.com/gorilla/websocket`
- `golang.org/x/crypto` (bcrypt)
- `github.com/google/uuid`

### Config struct (env-based, no third-party library)
```go
type Config struct {
    PostgresURL, RedisURL, SQSEndpoint string
    SQSIncomingQueue, SQSOutgoingQueue string
    Port string // default "8080"
}
```

---

## Phase 3 — Go Database Layer

**Goal:** Migrations embedded + auto-run at startup. All repository structs implemented.

### Files
- `backend/internal/db/migrations/001_initial_schema.sql` — same DDL as init.sql
- `backend/internal/db/migrate.go` — `//go:embed migrations/*.sql`; tracks applied versions in `schema_migrations` table
- `backend/internal/domain/types.go` — plain Go structs + typed errors (`ErrNotFound`, `ErrConflict`, `ErrUnauthorized`)
- `backend/internal/repository/agent_repo.go` — `FindByEmail`, `FindByID`
- `backend/internal/repository/session_repo.go` — backed by Redis; `Create(token, data, ttl)`, `Get`, `Delete`
- `backend/internal/repository/conversation_repo.go` — `FindAll(filters)`, `FindByID`, `SetOwner`, `FindLatestByCustomer`; `lastMessage` via LEFT JOIN LATERAL
- `backend/internal/repository/message_repo.go` — `FindByConversation`, `Insert`
- `backend/internal/repository/customer_repo.go` — `FindByID`
- `backend/internal/repository/channel_repo.go` — `FindAll`
- `backend/internal/repository/ingest_repo.go` — `FindCustomer`, `FindOrCreateConversation`, `InsertMessage`

---

## Phase 4 — Go REST API (Service + Handler Layer)

**Goal:** All REST endpoints working; auth middleware in place.

### Files
- `backend/internal/pubsub/publisher.go` — wraps `*redis.Client`; `Publish(channel, event any) error` (marshals JSON)
- `backend/internal/dto/request.go` — `LoginRequest`, `SendMessageRequest`, `OwnershipRequest`
- `backend/internal/dto/response.go` — JSON-tagged response structs matching `backend_requirements.md` exactly
- `backend/internal/handler/middleware.go` — `RequireAuth`: reads `Authorization: Bearer`, calls `sessionRepo.Get`, injects `AgentContext` into `context.Context`; 401 on miss
- `backend/internal/handler/router.go` — stdlib mux (Go 1.22+ method routing); registers all routes
- `backend/internal/handler/auth_handler.go` — `POST /auth/login`, `POST /auth/logout`
- `backend/internal/handler/conversation_handler.go` — `GET /conversations`, `GET /conversations/:id`, `PUT /conversations/:id/ownership`
- `backend/internal/handler/message_handler.go` — `GET /conversations/:id/messages`, `POST /conversations/:id/messages`
- `backend/internal/handler/customer_handler.go` — `GET /customers/:id`
- `backend/internal/handler/channel_handler.go` — `GET /channels`
- `backend/internal/service/auth_service.go` — bcrypt compare; token = `uuid.New().String()`; session TTL 24h
- `backend/internal/service/conversation_service.go` — `TakeOwnership`: returns `ErrConflict` if already owned by another agent; publishes `events:global` after mutation
- `backend/internal/service/message_service.go` — `Send`: inserts message → publishes `message.new` to `events:conversation:{id}` AND `conversation.updated` (lastMessage) to `events:global` (dual-publish per `last_message_propagation.md`)
- `backend/internal/service/customer_service.go` — fetches customer + derives `conversationStatus`
- `backend/internal/service/channel_service.go` — thin passthrough

### Error mapping
`writeError` helper: `ErrNotFound → 404`, `ErrConflict → 409`, `ErrUnauthorized → 401`, others → 500.

---

## Phase 5 — Go WebSocket + SQS Worker

**Goal:** WS upgrade endpoint + in-memory hub + SQS consumer; all running in one process.

### Files
- `backend/internal/ws/connection.go` — `ReadPump` + `WritePump` goroutines; fields: `conn`, `agentID`, `activeConversationID *string`
- `backend/internal/ws/hub.go` — `connections map[*Connection]struct{}` + `sync.RWMutex`; manages Redis subscribe/unsubscribe lifecycle per `redis_pubsub.md` Option C:
  - `events:global` always-on goroutine started at boot
  - `events:conversation:{id}` subscribed dynamically on `HandleViewOpen`, unsubscribed on `HandleViewClose`/`HandleDisconnect` when no other local connection is viewing it
- `backend/internal/handler/ws_handler.go` — upgrades HTTP; reads `?token=` query param; registers with Hub; starts read/write pumps
- `backend/internal/service/ingest_service.go` — `Receive(ctx, IngestPayload)`: findCustomer → findOrCreateConversation → insertMessage → publish events (dual-publish per `last_message_propagation.md`)
- `backend/internal/sqs/worker.go` — polls with `WaitTimeSeconds: 20`; calls `ingestService.Receive`; deletes message; stopped via context cancellation

### `main.go` additions (from Phase 2)
```
run migrations → build publisher → build hub → start hub.SubscribeGlobal(ctx) goroutine
→ start sqs.Worker goroutine → register /ws route → graceful shutdown on SIGTERM/SIGINT
```

---

## Phase 6 — Frontend Foundation

**Goal:** Next.js app scaffolded; Zustand store + auth context ready; no UI pages yet.

### Files
- `frontend/package.json` — `next@16`, `react@19`, `typescript`, `tailwindcss@4`, `zustand`, `zod`; dev: `vitest`, `@testing-library/react`, `jsdom`
- `frontend/tsconfig.json`, `frontend/next.config.ts`, `frontend/tailwind.config.ts`, `frontend/postcss.config.mjs`
- `frontend/components.json` — shadcn/ui, New York style, RSC=true, TSX=true
- `frontend/app/layout.tsx` — root layout; wraps `<AuthProvider>`
- `frontend/app/globals.css`
- `frontend/lib/store/types.ts` — `ConversationSummary`, `Message`, `StoreState` interfaces
- `frontend/lib/store/useStore.ts` — Zustand store; actions: `conversationPrepend`, `conversationMerge`, `messageAppend`, `setActiveConversation`, `setConversations`, `setMessages`
- `frontend/lib/auth/AuthContext.tsx` — React Context: `{ agent, token, login, logout }`; persists token to `localStorage`
- `frontend/lib/auth/useAuth.ts` — convenience hook
- `frontend/lib/api/client.ts` — `apiFetch(path, options)`: prepends `NEXT_PUBLIC_API_URL`, injects Bearer token, throws typed `ApiError` on non-2xx
- `frontend/lib/api/types.ts` — response type definitions matching `backend_requirements.md`

### Zustand store — `CONVERSATION_MERGE` must also update `activeConversation` detail if `id` matches `activeConversationId`.

---

## Phase 7 — Frontend Pages (Login + Inbox Layout + Columns)

**Goal:** Login page renders + works. 4-column inbox layout with live data from API (no WS yet).

### Files
- `frontend/app/page.tsx` — redirects to `/login` or `/inbox` based on auth token
- `frontend/app/login/page.tsx` + `frontend/components/auth/LoginForm.tsx` — Zod-validated form → `POST /auth/login` → `authContext.login()` → `router.push('/inbox')`
- `frontend/app/inbox/layout.tsx` — `grid-cols-[320px_280px_1fr_300px]`; renders `<AgentBar>` + 4 columns; calls `useWsService()` (stub for now, wired in Phase 9)
- `frontend/app/inbox/page.tsx` — empty-state placeholder
- `frontend/components/layout/AgentBar.tsx` — agent name, green online dot, Logout button → `POST /auth/logout` → `authContext.logout()`
- `frontend/components/inbox/InboxColumn.tsx` — fetches waiting + all conversations; renders search, channel filter chips, "Waiting for pickup" section, "All chat" section
- `frontend/components/inbox/MyOngoingColumn.tsx` — fetches `?status=ongoing&owner=me`; renders ongoing cards
- `frontend/components/inbox/ConversationCard.tsx` — customer name, channel badge, last message preview, timestamp, owner label
- `frontend/components/inbox/ChannelFilterChip.tsx`
- `frontend/components/inbox/SearchInput.tsx`
- `frontend/components/ui/` — shadcn/ui generated components (Button, Input, Card, Badge, etc.)

### Column data pattern
Columns use `useState` for their fetched list (prevents cross-column overwrites). They subscribe to Zustand store to apply WS mutations reactively on top of that local state.

---

## Phase 8 — Conversation Detail (Thread, Composer, Customer Panel)

**Goal:** Click a card → thread loads + sends messages + ownership controls work.

### Files
- `frontend/app/inbox/[conversationId]/page.tsx` — on route mount: fetch conversation, messages, customer; `store.setActiveConversation(id)` + `store.setMessages(msgs)`; on unmount: `store.setActiveConversation(null)`
- `frontend/components/conversation/ConversationHeader.tsx` — channel badge, customer name, status pill
- `frontend/components/conversation/MessageThread.tsx` — subscribes to `store.messages`; auto-scroll on append
- `frontend/components/conversation/MessageBubble.tsx` — right-aligned (agent), left-aligned (customer); short name + timestamp
- `frontend/components/conversation/MessageComposer.tsx` — textarea + Send; `POST /conversations/:id/messages`; clears textarea on success (WS echo delivers the message to store)
- `frontend/components/customer/CustomerPanel.tsx` — customer fields + `<OwnershipControls>`
- `frontend/components/customer/OwnershipControls.tsx` — Take/Release buttons; handles 409 ("owned by [name]"); on success: `store.conversationMerge(id, { owner, status })`
- `frontend/lib/api/conversations.ts` — API call helpers for conversation endpoints
- `frontend/lib/api/customers.ts`

---

## Phase 9 — Frontend WebSocket Integration

**Goal:** WS established on login; all server events flow through Zustand store; real-time updates in all views.

### Files
- `frontend/lib/ws/types.ts` — discriminated union for WS server event payloads
- `frontend/lib/ws/wsService.ts` — module singleton:
  ```ts
  initWebSocket(token)   // connects, registers onmessage dispatcher
  destroyWebSocket()
  openConversation(id)   // sends { event: "view:open", data: { conversationId } }
  closeConversation(id)  // sends { event: "view:close", data: { conversationId } }
  ```
  `onmessage` dispatches:
  - `conversation.new` → `store.conversationPrepend`
  - `conversation.updated` → `store.conversationMerge`
  - `message.new` → `store.messageAppend`

  `onclose` → exponential backoff reconnect (1s → 30s cap); on reconnect: re-fetch conversations (+ messages if conversation open) to catch missed events
- `frontend/lib/ws/useWsService.ts` — hook called once in `app/inbox/layout.tsx`; `initWebSocket(token)` on mount, `destroyWebSocket` on unmount
- **Update** `frontend/app/inbox/[conversationId]/page.tsx` — add `useEffect` calling `openConversation(id)` on mount, `closeConversation(id)` on unmount
- **Update** `frontend/app/inbox/layout.tsx` — wire `useWsService()` for real

### Column reactivity
`InboxColumn` + `MyOngoingColumn` subscribe to `store.conversations` via Zustand selector; `CONVERSATION_PREPEND` / `CONVERSATION_MERGE` automatically flow into rendered lists.

---

## Phase 10 — Seed Data + E2E Verification

**Goal:** `docker compose up` → immediately usable system with realistic demo data.

### Files
- `backend/internal/db/migrations/002_seed_data.sql` — idempotent (`ON CONFLICT DO NOTHING`):
  - 2 agents: `alice@aura.test` / `bob@aura.test`, password `password123` (bcrypt cost 10, pre-computed hashes)
  - 3 channels: LINE, IG, FB
  - 3 customers
  - 5 conversations: mix of waiting (no owner), ongoing (Alice owns one, Bob owns another), one with history
  - ~10 messages across conversations

### Verification Checklist
- [ ] `docker compose up` — all 5 containers healthy (postgres, redis, localstack, backend, frontend)
- [ ] `POST /auth/login` with `alice@aura.test` / `password123` → returns token
- [ ] `GET /conversations` → returns seeded conversations with `lastMessage`
- [ ] Browser: login → inbox renders with seeded conversations in correct sections
- [ ] Click a conversation → thread loads
- [ ] Send message → appears in thread; `lastMessage` on card updates in other browser tab via WS
- [ ] Take Ownership → owner updates in real time in both tabs
- [ ] POST a message to LocalStack SQS incoming queue → triggers `conversation.new` or `message.new` live in UI
- [ ] WS disconnect + reconnect → missed messages re-fetched correctly

---

## Phase Summary

| # | Phase | Key Output |
|---|---|---|
| 1 | Infrastructure | `docker-compose.yml`, `infra/`, schema DDL |
| 2 | Go foundation | `main.go`, config, DB/Redis platform |
| 3 | Go DB layer | Migrations, all repositories, domain types |
| 4 | Go REST API | Services, handlers, router, DTOs, publisher |
| 5 | Go WS + SQS | Hub, WS handler, SQS worker, ingest service |
| 6 | Frontend foundation | Next.js, Zustand store, auth context, API client |
| 7 | Frontend pages | Login, inbox layout, inbox columns |
| 8 | Conversation detail | Thread, composer, customer panel, ownership |
| 9 | WS integration | wsService, store-driven real-time updates |
| 10 | Seed + E2E | Demo data, full verification |

Phases 1–5 and 6 can proceed in parallel (frontend does not depend on backend compilation).

## Reference Docs (source of truth for implementation)
- `requirements/current/backend_requirements.md` — API contract (request/response shapes, status codes)
- `requirements/current/system_designs/rest_api_pseudocode.md` — handler/service/repo pseudocode
- `requirements/current/system_designs/redis_pubsub.md` — hub subscribe/unsubscribe lifecycle
- `requirements/current/system_designs/websocket_client.md` — Zustand store actions + wsService reconnect pattern
- `requirements/current/system_designs/last_message_propagation.md` — dual-publish rule (applied in both `message_service.go` and `ingest_service.go`)
- `requirements/current/system_designs/sqs_worker.md` — ingest service logic
- `requirements/current/system_designs/postgres_schema.md` — schema + index decisions
- `frontend stack.md` — Next.js 16, React 19, TS strict, Tailwind 4, shadcn/ui New York, Zustand, Zod, Vitest+RTL, pnpm
