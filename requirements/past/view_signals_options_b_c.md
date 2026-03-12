# view:open / view:close Signals — Archived Options B and C

Options not selected. Option A (Explicit WebSocket Messages from Client) was chosen. See `requirements/current/system_designs/view_signals.md`.

---

## Option B — Implicit Signaling via REST Calls

No new signals or messages. Server infers view state from existing REST traffic. When the client calls `GET /conversations/:id/messages`, the server treats that as `view:open` for that agent's WS connection.

```
// In handleListMessages (existing REST handler):
function handleListMessages(request):
  [requireAuth]
  conversationId = request.params.id
  ws = connectionMap.findByAgentId(request.agent.agentId)

  if ws:
    prevConvId = connectionMap[ws].activeConversationId
    if prevConvId and prevConvId != conversationId:
      if no other local connection is still viewing prevConvId:
        redis.unsubscribe("events:conversation:" + prevConvId)
    connectionMap[ws].activeConversationId = conversationId
    if no other local connection is viewing conversationId:
      redis.subscribe("events:conversation:" + conversationId)

  messages = messageService.listByConversation(conversationId)
  return 200 messages.map(toMessageResponse)

// On WS disconnect: clean up as normal
socket.onclose = function():
  if connectionMap[ws].activeConversationId:
    convId = connectionMap[ws].activeConversationId
    connectionMap.delete(ws)
    if no other local connection is still viewing convId:
      redis.unsubscribe("events:conversation:" + convId)
```

There is no explicit `view:close` — unsubscription happens when the agent opens a different conversation (triggering a new `GET /conversations/:id/messages` call) or disconnects.

### Pros
- Zero new client-side logic — piggybacks on a REST call the client already makes when opening a conversation
- No new message types or protocol to maintain

### Cons
- No explicit close signal — subscriptions linger until the agent navigates away or disconnects
- Couples REST handler logic to WS connection state management
- Requires mapping HTTP requests to WS connections by `agentId`, which may not always be reliable (e.g., agent has multiple tabs open)

---

## Option C — Subscription Follows Ownership, Not Viewing

No view signal at all. The server subscribes to `events:conversation:{id}` based on ownership rather than which conversation is being viewed. When an agent takes ownership, their instance subscribes. When they release or disconnect, the instance unsubscribes.

```
// On conversation.updated received on events:global (ownership taken):
if event.data.changes.owner?.agentId == locallyConnectedAgentId:
  connectionMap[ws].activeConversationId = conversationId
  if no other local connection is subscribed to conversationId:
    redis.subscribe("events:conversation:" + conversationId)

// On conversation.updated received on events:global (ownership released):
if previously subscribed and no longer owned by a locally connected agent:
  if no other local connection is still viewing conversationId:
    redis.unsubscribe("events:conversation:" + conversationId)

// On WS disconnect:
if connectionMap[ws].activeConversationId:
  convId = connectionMap[ws].activeConversationId
  connectionMap.delete(ws)
  if no other local connection is subscribed to convId:
    redis.unsubscribe("events:conversation:" + convId)
```

Under this model, `message.new` is delivered to the owning agent's instance only. Non-owning agents viewing the thread (e.g., a supervisor) would not receive `message.new` via this channel and would need a supplementary mechanism.

### Pros
- No client-side signal needed; subscription lifecycle is fully server-driven
- Simple rule: subscribed ↔ owns the conversation

### Cons
- Non-owning agents (supervisors, agents viewing another's thread) do not receive `message.new` in real time
- Subscription state is derived from ownership events, adding indirect dependency on the `events:global` handler
