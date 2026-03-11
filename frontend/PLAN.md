# Unified Inbox — Implementation Plan

> Stack: Next.js 16 (App Router) · React 19 · TypeScript strict · Tailwind CSS 4 · shadcn/ui (New York) · Zustand · Zod · Vitest · pnpm

---

## 1. Project Structure

```
frontend/
├── src/
│   ├── app/
│   │   ├── layout.tsx                        # Root layout — providers, fonts
│   │   ├── (auth)/login/page.tsx
│   │   └── (app)/
│   │       ├── layout.tsx                    # App shell layout with NavSidebar
│   │       └── inbox/page.tsx                # /inbox route — mounts InboxShell
│   │
│   ├── components/
│   │   ├── layout/
│   │   │   ├── NavSidebar.tsx                # 52px dark sidebar, icon nav
│   │   │   └── AppShell.tsx                  # flex row container for 4 regions
│   │   └── inbox/
│   │       ├── InboxShell.tsx                # Orchestrator — wires all 4 regions
│   │       ├── left-column/
│   │       │   ├── LeftColumn.tsx            # 220px container
│   │       │   ├── SearchBar.tsx             # Controlled search input (300ms debounce)
│   │       │   ├── ChannelFilterChips.tsx    # All / LINE / IG / FB chips
│   │       │   ├── WaitingSection.tsx        # "Waiting for pickup" + red badge
│   │       │   └── AllChatSection.tsx        # "All chat" + grey badge
│   │       ├── secondary-column/
│   │       │   ├── SecondaryColumn.tsx       # 200px container
│   │       │   └── MyOngoingSection.tsx      # Conversations assigned to me
│   │       ├── shared/
│   │       │   ├── ContactCard.tsx           # Reused across all 3 lists (pure/presentational)
│   │       │   ├── ChannelDot.tsx            # Colored dot overlay on avatars
│   │       │   └── StatusPill.tsx            # Yellow=Waiting / Green=Ongoing
│   │       ├── workspace/
│   │       │   ├── MainWorkspace.tsx         # flex:1 container
│   │       │   ├── ProfileHeader.tsx         # 72px header with actions
│   │       │   ├── ThreadArea.tsx            # Scrollable bubble list (auto-scroll)
│   │       │   ├── MessageBubble.tsx         # Customer (white/border) | Agent (indigo)
│   │       │   ├── SystemEvent.tsx           # Centered system event pill
│   │       │   └── Composer.tsx              # Toolbar + textarea + send button
│   │       └── right-panel/
│   │           ├── RightPanel.tsx            # 240px scrollable panel
│   │           ├── IdentitySection.tsx
│   │           ├── ContactInfoSection.tsx
│   │           ├── ConversationMetaSection.tsx
│   │           ├── TagsSection.tsx
│   │           ├── AgentNoteSection.tsx      # Editable, saves on blur
│   │           └── OrderHistorySection.tsx
│   │
│   ├── stores/
│   │   ├── inboxStore.ts                     # Conversations, selection, filters
│   │   ├── conversationStore.ts              # Active thread messages (isolated)
│   │   └── uiStore.ts                        # Panel visibility, composer state
│   │
│   ├── actions/
│   │   ├── conversations.ts                  # pickUp, transfer, resolve
│   │   ├── messages.ts                       # sendMessage
│   │   └── notes.ts                          # saveAgentNote
│   │
│   ├── types/
│   │   ├── channel.ts
│   │   ├── conversation.ts
│   │   ├── message.ts
│   │   ├── customer.ts
│   │   └── agent.ts
│   │
│   ├── lib/
│   │   ├── api/
│   │   │   ├── client.ts                     # Fetch wrapper
│   │   │   └── endpoints.ts                  # Centralised URL constants
│   │   ├── validators/
│   │   │   ├── conversationSchema.ts         # Zod schemas
│   │   │   └── messageSchema.ts
│   │   └── utils/
│   │       ├── time.ts                       # formatRelativeTime (2m, 1h…)
│   │       └── channel.ts                    # CHANNEL_CONFIG constant
│   │
│   ├── context/
│   │   ├── AuthContext.tsx                   # Current agent session
│   │   └── BusinessUnitContext.tsx           # Connected channels per BU
│   │
│   └── hooks/
│       ├── useConversations.ts               # Fetch + write to inboxStore
│       ├── useActiveConversation.ts          # Fetch thread + customer on selection change
│       └── useRealtimeInbox.ts               # SSE subscription → store dispatch
│
└── tests/
    ├── components/
    │   ├── ContactCard.test.tsx
    │   ├── ChannelDot.test.tsx
    │   └── Composer.test.tsx
    └── stores/
        └── inboxStore.test.ts
```

---

## 2. Core Types

### `src/types/channel.ts`

```typescript
export const CHANNELS = ['LINE', 'INSTAGRAM', 'FACEBOOK'] as const;
export type Channel = typeof CHANNELS[number];

export interface ChannelConfig {
  id: Channel;
  label: string;
  hexColor: string;
  shortCode: string;   // 'L' | 'I' | 'F'
}

export const CHANNEL_CONFIG: Record<Channel, ChannelConfig> = {
  LINE:      { id: 'LINE',      label: 'LINE',     hexColor: '#06b050', shortCode: 'L' },
  INSTAGRAM: { id: 'INSTAGRAM', label: 'IG',       hexColor: '#e1306c', shortCode: 'I' },
  FACEBOOK:  { id: 'FACEBOOK',  label: 'Facebook', hexColor: '#1877f2', shortCode: 'F' },
};
```

### `src/types/conversation.ts`

```typescript
import type { Channel } from './channel';

export type ConversationStatus = 'waiting' | 'ongoing' | 'resolved';

export interface Conversation {
  id: string;
  channel: Channel;
  customerId: string;
  customerDisplayName: string;
  customerAvatarUrl: string | null;
  channelHandle: string;          // @username or LINE display ID
  status: ConversationStatus;
  assignedAgentId: string | null;
  lastMessagePreview: string;
  lastActivityAt: string;         // ISO 8601
  unreadCount: number;
  tags: string[];
  businessUnitId: string;
}

export interface ConversationListFilters {
  channel: Channel | 'ALL';
  search: string;                 // debounced free text
}
```

### `src/types/message.ts`

```typescript
export type MessageSenderType = 'customer' | 'agent' | 'system';

export interface Message {
  id: string;
  conversationId: string;
  senderType: MessageSenderType;
  senderId: string | null;        // null for system events
  senderName: string;
  content: string;
  sentAt: string;                 // ISO 8601
  isRead: boolean;
}

export interface SystemEvent {
  id: string;
  conversationId: string;
  eventType: 'agent_pickup' | 'agent_transfer' | 'resolved' | 'conversation_started';
  description: string;
  occurredAt: string;
}

export type ThreadItem =
  | ({ itemType: 'message' } & Message)
  | ({ itemType: 'event'   } & SystemEvent);
```

### `src/types/customer.ts`

```typescript
import type { Channel } from './channel';

export interface CustomerProfile {
  id: string;
  displayName: string;
  avatarUrl: string | null;
  phone: string | null;
  email: string | null;
  location: string | null;
  channels: Array<{ channel: Channel; handle: string }>;
  tags: string[];
  agentNote: string;
  orderHistory: OrderSummary[];
}

export interface OrderSummary {
  orderId: string;
  createdAt: string;
  status: string;
  totalAmount: number;
  currency: string;
}
```

### `src/types/agent.ts`

```typescript
export interface Agent {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  role: 'agent' | 'supervisor' | 'admin';
  businessUnitId: string;
}
```

---

## 3. Component Hierarchy

```
app/(app)/inbox/page.tsx
└── InboxShell
    ├── LeftColumn  [w-[220px] border-r bg-gray-50]
    │   ├── ColHeader ("Inbox")
    │   ├── SearchBar  → inboxStore.setSearch (300ms debounce)
    │   ├── ChannelFilterChips  → inboxStore.setChannelFilter
    │   ├── WaitingSection
    │   │   ├── SectionLabel + Badge (red, count)
    │   │   └── ContactCard[] (status === 'waiting')
    │   └── AllChatSection
    │       ├── SectionLabel + Badge (grey, count)
    │       └── ContactCard[] (all visible conversations)
    │
    ├── SecondaryColumn  [w-[200px] border-r bg-gray-50]
    │   ├── ColHeader ("My Ongoing")
    │   └── MyOngoingSection
    │       ├── SectionLabel + Badge (grey, count)
    │       └── ContactCard[] (status === 'ongoing' && assignedAgentId === me)
    │
    ├── MainWorkspace  [flex-1 flex flex-col min-w-0]
    │   ├── ProfileHeader  [h-[72px] border-b bg-white]
    │   │   ├── Avatar + ChannelDot
    │   │   ├── ProfileInfo: name, channelHandle, StatusPill
    │   │   └── HeaderActions: Transfer | Resolve | + Note
    │   ├── ThreadArea  [flex-1 overflow-y-auto bg-slate-50]
    │   │   └── ThreadItem[]
    │   │       ├── MessageBubble.customer — white/border, left-aligned
    │   │       ├── MessageBubble.agent    — indigo, right-aligned
    │   │       └── SystemEvent            — centered pill
    │   └── Composer  [border-t bg-white]
    │       ├── ComposerToolbar (B / I / Link / Attach / Emoji / QuickReply)
    │       ├── ComposerInput → conversationStore.draftMessage
    │       └── ComposerFooter: hint + Send button → sendMessage action
    │
    └── RightPanel  [w-[240px] border-l overflow-y-auto bg-white]
        ├── IdentitySection: big avatar + ChannelDot + name + handle
        ├── ContactInfoSection: phone, email, location
        ├── ConversationMetaSection: status, assignedTo, channel, startedAt
        ├── TagsSection
        ├── AgentNoteSection: editable yellow note-box, saves on blur
        └── OrderHistorySection
```

**Key rules:**
- `ContactCard` is purely presentational — receives `conversation: Conversation` + `isSelected: boolean`, no store reads.
- `ChannelDot` reads color/shortCode from `CHANNEL_CONFIG[channel]`.
- `StatusPill` maps `'waiting'` → yellow, `'ongoing'` → green.

---

## 4. State Management

### Context vs. Zustand boundary

| Concern | Mechanism | Reason |
|---|---|---|
| Logged-in agent (id, name, role) | `AuthContext` | Stable, session-scoped, no mutations |
| Connected channels per BU | `BusinessUnitContext` | Stable, session-scoped |
| Conversation lists + filters + selection | `inboxStore` (Zustand) | Mutated frequently |
| Active thread messages + draft | `conversationStore` (Zustand) | Isolated to prevent list re-renders |
| Panel open/close, composer focus | `uiStore` (Zustand) | UI-only state |

### `inboxStore` shape

```typescript
interface InboxState {
  conversations: Conversation[];
  filters: ConversationListFilters;
  selectedConversationId: string | null;

  // Actions
  setConversations: (c: Conversation[]) => void;
  upsertConversation: (c: Conversation) => void;   // for real-time updates
  removeConversation: (id: string) => void;
  setSelectedConversation: (id: string | null) => void;
  setSearch: (q: string) => void;
  setChannelFilter: (ch: Channel | 'ALL') => void;
}

// Selectors (pure functions, used with useInboxStore(selector))
export const selectWaiting = (state: InboxState) =>
  state.conversations
    .filter(c => c.status === 'waiting')
    .filter(applyFilters(state.filters))
    .sort(byLastActivity);

export const selectMyOngoing = (agentId: string) => (state: InboxState) =>
  state.conversations
    .filter(c => c.status === 'ongoing' && c.assignedAgentId === agentId)
    .sort(byLastActivity);

export const selectAllConversations = (state: InboxState) =>
  state.conversations
    .filter(applyFilters(state.filters))
    .sort(byLastActivity);
```

### `conversationStore` shape

```typescript
interface ConversationState {
  threadItems: ThreadItem[];
  isLoading: boolean;
  draftMessage: string;

  setThread: (items: ThreadItem[]) => void;
  appendThreadItem: (item: ThreadItem) => void;
  setDraft: (text: string) => void;
  clearDraft: () => void;
}
```

---

## 5. Server Actions & API Routes

### Server Actions (mutations — Zod validated)

```typescript
// src/actions/conversations.ts
pickUpConversation(conversationId: string): Promise<Conversation>
transferConversation(conversationId: string, targetAgentId: string): Promise<Conversation>
resolveConversation(conversationId: string): Promise<Conversation>

// src/actions/messages.ts
sendMessage(conversationId: string, content: string): Promise<Message>

// src/actions/notes.ts
saveAgentNote(conversationId: string, note: string): Promise<void>
```

Pattern: validate with Zod → call backend → return updated entity → caller calls `inboxStore.upsertConversation(result)`.

### Route Handlers (reads)

```
GET /api/conversations                      paginated list
GET /api/conversations/[id]/messages        thread, cursor-paginated
GET /api/customers/[id]                     customer profile for right panel
GET /api/conversations/stream               SSE: real-time conversation updates
```

### Zod schemas (`src/lib/validators/conversationSchema.ts`)

```typescript
export const PickUpSchema    = z.object({ conversationId: z.string().uuid() });
export const TransferSchema  = z.object({ conversationId: z.string().uuid(), targetAgentId: z.string().uuid() });
export const SendMessageSchema = z.object({ conversationId: z.string().uuid(), content: z.string().min(1).max(4000) });
```

### SSE real-time events

The SSE stream (`/api/conversations/stream`) emits:
- `ConversationUpdated` → `inboxStore.upsertConversation(payload)`
- `NewMessage` → `conversationStore.appendThreadItem(payload)`
- `AgentAssigned` → `inboxStore.upsertConversation(payload)`

Consumed by `useRealtimeInbox` hook, mounted inside `InboxShell`.

---

## 6. Implementation Phases

| Phase | Focus | Key Deliverable |
|---|---|---|
| ~~**1**~~ | ~~Bootstrap~~ | ~~Next.js 16 scaffold, Tailwind 4, shadcn/ui New York, Zustand, Zod, Vitest, `@/` alias~~ ✅ |
| ~~**2**~~ | ~~Types & validators~~ | ~~All `src/types/` files, `CHANNEL_CONFIG`, Zod schemas, `formatRelativeTime` util~~ ✅ |
| ~~**3**~~ | ~~Auth & BU context~~ | ~~`AuthContext`, `BusinessUnitContext` — mocked for dev~~ ✅ |
| ~~**4**~~ | ~~Zustand stores~~ | ~~`inboxStore` + selectors, `conversationStore`, `uiStore` + unit tests~~ ✅ |
| ~~**5**~~ | ~~Static shell~~ | ~~`NavSidebar`, `AppShell`, `InboxShell` 4-column layout at 1280px~~ ✅ |
| ~~**6**~~ | ~~Shared atoms~~ | ~~`ChannelDot`, `StatusPill`, `ContactCard` + RTL tests~~ ✅ |
| ~~**7**~~ | ~~Left + secondary columns~~ | ~~`SearchBar` (debounced), `ChannelFilterChips`, `WaitingSection`, `AllChatSection`, `MyOngoingSection`~~ ✅ |
| ~~**8**~~ | ~~Main workspace~~ | ~~`ProfileHeader`, `MessageBubble`, `SystemEvent`, `ThreadArea` (auto-scroll), `Composer`~~ ✅ |
| ~~**9**~~ | ~~Right panel~~ | ~~All 6 sections; `AgentNoteSection` auto-saves on blur with 500ms debounce~~ ✅ |
| ~~**10**~~ | ~~Mock API + data fetching~~ | ~~Route handlers with mock data, `useConversations`, `useActiveConversation` hooks~~ ✅ |
| ~~**11**~~ | ~~Real-time~~ | ~~SSE route handler, `useRealtimeInbox` hook, optimistic store updates~~ ✅ |
| ~~**12**~~ | ~~Actions wired~~ | ~~Transfer dialog (shadcn Dialog), Resolve flow, pickup on card click, Send, Note focus~~ ✅ |
| ~~**13**~~ | ~~Polish & a11y~~ | ~~`aria-label` on icon buttons, keyboard nav (↑↓ lists, Enter opens), loading skeletons, empty states~~ ✅ |
| ~~**14**~~ | ~~Testing~~ | ~~Full RTL component tests + store unit tests~~ ✅ |

---

## 7. Key Technical Decisions

| Decision | Choice | Rationale |
|---|---|---|
| Real-time transport | **SSE** not WebSocket | Inbox only needs server → client push; mutations already go via server actions over HTTPS |
| Filtering/sorting | **Client-side Zustand selectors** | O(hundreds) conversations per session; instant response, no round-trip needed |
| Thread store isolated | `conversationStore` ≠ `inboxStore` | New message in thread must not trigger contact list re-renders |
| Mutations | **Server Actions** | Colocated Zod validation, built-in CSRF protection, clean DX |
| Reads | **Route Handlers** | Support streaming, caching, cursor pagination natively |
| `ContactCard` | **Pure presentational** | Used in 3 lists; zero store coupling → trivially testable |
| Channel config | **`CHANNEL_CONFIG` constant** | Adding a 4th channel = one object entry, zero component changes |
| Composer rich text | **Plain `<textarea>` first** | Defer Tiptap/Lexical until core data flows are proven; toolbar rendered as TODO affordances |
| Agent note persistence | **On blur + 500ms debounce** | Reduces server action calls; shows "Saving…" via local component state |

---

## 8. Critical Files

These must be correct before anything else is built — every other file depends on them:

1. **`src/types/conversation.ts`** — `Conversation`, `ConversationStatus`, `ConversationListFilters`
2. **`src/stores/inboxStore.ts`** — selector signatures determine correct list re-rendering
3. **`src/components/inbox/InboxShell.tsx`** — integration point for all 4 regions + data hooks
4. **`src/components/inbox/shared/ContactCard.tsx`** — highest-reuse component across all 3 lists
5. **`src/actions/conversations.ts`** — most business-critical mutations; must include Zod validation + correct return shapes
