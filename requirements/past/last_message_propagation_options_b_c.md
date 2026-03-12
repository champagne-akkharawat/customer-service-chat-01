# lastMessage Propagation — Archived Options B and C

Options not selected. Option A (Dual Publish: message.new + conversation.updated) was chosen. See `requirements/current/system_designs/last_message_propagation.md`.

---

## Option B — Move message.new to events:global

Eliminate `events:conversation:{id}` entirely. Broadcast all `message.new` events to `events:global`. Every connected client receives every message; the client appends to the thread only if `conversationId` matches `activeConversationId`, and always updates `lastMessage` on the conversation card.

```
// Server: single publish for every new message
redis.publish("events:global", JSON.stringify({
  event: "message.new",
  data: { conversationId, message: toMessageDto(message, sender) }
}))

// Client wsService.js: handler unchanged — now received by all clients
if payload.event == "message.new":
  store.dispatch(MESSAGE_APPEND(payload.data.conversationId, payload.data.message))

// MESSAGE_APPEND store action:
action MESSAGE_APPEND(conversationId, message):
  if state.activeConversationId == conversationId:
    state.messages = [...state.messages, message]
  store.dispatch(CONVERSATION_MERGE(conversationId, {
    lastMessage: { preview: message.content, timestamp: message.timestamp }
  }))
```

This also eliminates the need for dynamic Redis subscribe/unsubscribe on `view:open` / `view:close`, simplifying the Redis subscription lifecycle significantly.

### Pros
- Simpler overall — one channel, one publish per message, no dynamic subscription management
- Solves `lastMessage` staleness and removes the need for `view:open` / `view:close` signals simultaneously

### Cons
- Every client receives every `message.new` from every active conversation, regardless of whether they care
- At high conversation volume, this increases unnecessary WS traffic to all connected clients

---

## Option C — Polling Fallback for List View

Keep the current publish model unchanged (`message.new` stays on `events:conversation:{id}`). Clients on the list view periodically re-fetch `GET /conversations` to catch `lastMessage` updates they missed.

```
// Client: on mount, start refresh interval
function startListRefresh():
  setInterval(async function():
    conversations = await fetch("GET /conversations")
    store.dispatch(CONVERSATIONS_RELOAD(conversations))
  , intervalMs=30000)

// CONVERSATIONS_RELOAD replaces the full list in the store
action CONVERSATIONS_RELOAD(conversations):
  state.conversations = conversations
```

The interval can be shortened (e.g., 10s) if freshness matters more, at the cost of higher server load.

### Pros
- Zero server-side changes
- Polling also catches any other missed updates (e.g., ownership changes during a reconnect gap)

### Cons
- `lastMessage` is always up to 30s stale for list viewers
- Periodic polling adds baseline server load regardless of activity
- Inconsistent UX — ownership updates are real-time but `lastMessage` is not
