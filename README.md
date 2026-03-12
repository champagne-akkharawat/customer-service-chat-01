# Aura Wellness — Customer Service Chat

A real-time customer service inbox that unifies inbound messages from LINE, Instagram, and Facebook into a single agent interface. Agents can claim conversations, exchange messages, and see live updates across multiple browser sessions.

## Stack

| Layer | Technology |
|---|---|
| Backend | Go 1.24, stdlib `net/http` (Go 1.22+ routing) |
| Database | PostgreSQL 16 |
| Cache / Pub-Sub | Redis 7 |
| Queue | AWS SQS via LocalStack (local) |
| Frontend | Next.js 16, React 19, TypeScript |
| Styling | Tailwind CSS 4, shadcn/ui |
| State | Zustand 5 |
| DevOps | Docker, Docker Compose |

## Quick Start

```bash
docker compose up
```

Starts five services: PostgreSQL, Redis, LocalStack (SQS), Go backend (`:8080`), Next.js frontend (`:3000`).

The backend runs schema migrations and seed data automatically on first boot.

Open **http://localhost:3000** and log in with one of the demo accounts:

| Email | Password |
|---|---|
| alice@aura.test | password123 |
| bob@aura.test | password123 |

Open a second browser tab (or incognito window) as the other agent to see real-time sync in action.

## Environment Variables

Copy `.env.example` to `.env` if running services outside Docker:

```env
POSTGRES_URL=postgres://aura:aura@localhost:5432/aura?sslmode=disable
REDIS_URL=redis://localhost:6379
SQS_ENDPOINT=http://localhost:4566
SQS_INCOMING_QUEUE=aura-incoming
SQS_OUTGOING_QUEUE=aura-outgoing
PORT=8080
NEXT_PUBLIC_API_URL=http://localhost:8080
```

Docker Compose injects these values automatically.

## Project Structure

```
.
├── backend/                  # Go monolith (REST + WebSocket + SQS worker)
│   ├── cmd/server/main.go    # Entry point
│   └── internal/
│       ├── config/           # Env config struct
│       ├── domain/           # Types and error definitions
│       ├── db/migrations/    # Embedded SQL migrations
│       ├── repository/       # Data access layer
│       ├── service/          # Business logic
│       ├── handler/          # HTTP and WebSocket handlers + router
│       ├── ws/               # WebSocket hub
│       ├── pubsub/           # Redis event publisher
│       └── sqs/              # SQS consumer worker
├── frontend/                 # Next.js app
│   ├── app/                  # Pages (login, inbox, conversation detail)
│   ├── components/           # UI components
│   └── lib/                  # Zustand store, API client, WebSocket service
├── infra/
│   ├── postgres/init.sql     # Schema DDL
│   └── localstack/init-sqs.sh
├── docker-compose.yml
└── .env.example
```

## Features

- **Unified inbox** — waiting conversations from all channels in one view
- **Conversation ownership** — agents take/release conversations; conflicts return 409 with the current owner
- **Real-time sync** — WebSocket pushes `conversation.new`, `conversation.updated`, and `message.new` events to all connected agents
- **Outbound queue** — agent replies are published to an SQS queue for downstream channel delivery
- **Session auth** — Redis-backed UUID tokens with 24-hour TTL

## API

All endpoints require `Authorization: Bearer <token>` except `/auth/login`.

| Method | Path | Description |
|---|---|---|
| POST | `/auth/login` | Authenticate, receive token |
| POST | `/auth/logout` | Invalidate session |
| GET | `/conversations` | List conversations (filterable by status, owner, channel, search) |
| GET | `/conversations/:id` | Conversation metadata |
| GET | `/conversations/:id/messages` | Message history |
| POST | `/conversations/:id/messages` | Send a reply |
| PUT | `/conversations/:id/ownership` | Take or release ownership |
| GET | `/customers/:id` | Customer profile |
| GET | `/channels` | Connected channels |

**WebSocket:** `ws://localhost:8080/ws?token=<token>`

Events received: `conversation.new`, `conversation.updated`, `message.new`
Events sent: `view:open`, `view:close` (subscribe/unsubscribe to per-conversation events)

## Local Development

**Backend**

```bash
cd backend
go run ./cmd/server
```

Requires PostgreSQL, Redis, and LocalStack running locally (see `.env.example`).

**Frontend**

```bash
cd frontend
pnpm install
pnpm dev        # http://localhost:3000
pnpm test       # Vitest
```

## Simulate an Inbound Message

```bash
aws --endpoint-url=http://localhost:4566 --region us-east-1 --no-sign-request sqs send-message --queue-url http://localhost:4566/000000000000/aura-incoming --message-body '{"customerId":"c1000000-0000-0000-0000-000000000001","channelId":1,"content":"Hello from LINE"}'
```

The message will appear in the inbox in real time.

## Database Schema

| Table | Key Columns |
|---|---|
| `agents` | agent_id, email, password_hash, full_name, short_name |
| `channels` | channel_id, name, type (LINE/IG/FB) |
| `customers` | customer_id, full_name, phone, email, location |
| `conversations` | conversation_id, status (waiting/ongoing), channel_id, customer_id, owner_agent_id |
| `conversation_histories` | message_id, conversation_id, sender_type (agent/customer), content |
