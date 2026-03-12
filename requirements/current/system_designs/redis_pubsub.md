# Redis — Pub/Sub & Session Design

Selected option: **Option C — Topic-Based Channels**. Options A and B archived to `requirements/past/redis_pubsub_options_a_b.md`.

---

## Session Schema

```
Key:    session:{token}
Type:   Hash
TTL:    86400 (24 hours)
Fields: agentId, fullName, shortName
```

Token is created on `POST /auth/login` and deleted on `POST /auth/logout`.

---

## Pub/Sub Channels

```
Channel: events:global
    Used for: conversation.new, conversation.updated
    Subscribed by: every server instance on startup (always-on)

Channel: events:conversation:{conversationId}
    Used for: message.new
    Subscribed by: a server instance only while ≥1 agent on that instance has the conversation open
```

---

## Connection Tracking (in-memory, per server instance)

```
Map: wsConnection -> { agentId, activeConversationId | null }
```

No Redis schema needed for connection tracking. Each instance manages its own map locally.

---

## Publish/Subscribe Logic

### On server startup
```
redis.subscribe("events:global")
```

### On conversation.new or conversation.updated
```
redis.publish("events:global", JSON.stringify({ event, data }))
```
All instances receive it and push to all locally connected WebSocket clients.

### When an agent opens a conversation (client signals view:open)
```
connectionMap[ws].activeConversationId = conversationId
if no other local connection is already viewing conversationId:
  redis.subscribe("events:conversation:{conversationId}")
```

### On message.new
```
redis.publish("events:conversation:{conversationId}", JSON.stringify({ event, data }))
```
Only instances subscribed to that channel receive it. Each receiving instance pushes it to locally connected agents whose `activeConversationId` matches.

### When an agent closes a conversation or disconnects (view:close / ws close)
```
connectionMap[ws].activeConversationId = null
if no other local connection is still viewing conversationId:
  redis.unsubscribe("events:conversation:{conversationId}")
```

---

## Pros
- `message.new` events are delivered only to instances (and agents) that have the conversation open — reduces unnecessary traffic
- `events:global` keeps conversation-level broadcasts simple and always-on
- Supports horizontal scaling; each instance manages its own subscriptions dynamically

## Cons
- Subscription lifecycle must handle edge cases: abrupt disconnects, server crashes leaving stale subscriptions, race conditions on concurrent open/close
- Dynamic SUBSCRIBE/UNSUBSCRIBE on every conversation open/close adds Redis round-trips
- Requires a reliable `view:open` / `view:close` signal from the client (or a server-side heuristic) to drive subscribe/unsubscribe correctly
