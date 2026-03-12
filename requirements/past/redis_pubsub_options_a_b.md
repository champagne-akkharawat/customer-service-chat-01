# Redis Pub/Sub — Options A & B (Archived)

**Archived:** Option C (Topic-Based Channels) was selected. These options are kept for future reference.

---

## Option A: In-Process Broadcast (Redis for Sessions Only)

### Channel Structure

None. No Redis pub/sub channels are used. Event delivery is handled entirely by an in-process event emitter (e.g., Node.js `EventEmitter` or equivalent).

### Session Schema

```
Key:    session:{token}
Type:   Hash
TTL:    86400
Fields: agentId, fullName, shortName
```

### Connection Tracking Schema

Held in memory only. The server maintains a map of `agentId -> Set<WebSocket>` (to support multiple tabs/connections per agent). No Redis schema is needed.

### Publish/Subscribe Logic

- When a new conversation is created or a conversation is updated, application logic emits an in-process event (e.g., `conversation.new`, `conversation.updated`).
- The WebSocket layer listens for these events and iterates over all connected WebSocket clients, pushing the event payload to each.
- When a new message arrives, the server emits `message.new` in-process. The WebSocket layer pushes it to all agents (or, optionally, only to those with the conversation open — tracked in memory).

### Pros

- Simplest possible implementation; no Redis pub/sub configuration or management.
- Zero network round-trips for event delivery — purely in-process.
- Session lookup remains fast (single Redis GET/HGETALL).

### Cons

- Does not support horizontal scaling. If a second server instance is added, agents connected to instance A will not receive events triggered on instance B.
- Migrating away from this option later requires introducing pub/sub and replacing the in-process event emitter calls throughout the codebase.
- In-memory connection state is lost on server restart.

---

## Option B: Redis Pub/Sub with a Single Global Channel

### Channel Structure

```
Channel: chat:events
```

All event types (`conversation.new`, `conversation.updated`, `message.new`) are published to this single channel.

### Session Schema

```
Key:    session:{token}
Type:   Hash
TTL:    86400
Fields: agentId, fullName, shortName
```

### Connection Tracking Schema

Held in memory per server instance. Each instance maintains a map of `agentId -> Set<WebSocket>`. No Redis schema is needed for connection tracking; the pub/sub fan-out is handled at the WebSocket layer after each instance receives a message from the channel.

### Publish/Subscribe Logic

- Each server instance subscribes to `chat:events` on startup.
- When any event occurs (new conversation, updated conversation, new message), the originating instance publishes a JSON payload to `chat:events`. The payload includes an `eventType` field and all relevant data.
- Every server instance receives the published message, then fans it out to all locally connected WebSocket clients.
- Agents perform any client-side filtering (e.g., ignoring `message.new` for conversations they do not have open).

### Pros

- Simple pub/sub setup: one channel to subscribe to, one channel to publish to.
- Supports horizontal scaling out of the box — all server instances receive all events.
- Easy to reason about and debug; all traffic is on one channel.

### Cons

- Every `message.new` event is broadcast to all connected agents, even those who do not have the relevant conversation open. For high message volume this increases unnecessary network traffic to clients.
- Filtering responsibility is pushed entirely to the client, which receives and discards events it does not need.
- A single channel becomes a bottleneck if event volume is very high (unlikely at this scale, but worth noting).
