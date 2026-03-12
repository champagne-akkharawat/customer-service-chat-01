# view:open / view:close Signal Design

Selected option: **Option A — Explicit WebSocket Messages from Client**. Options B and C archived to `requirements/past/view_signals_options_b_c.md`.

**Problem:** The Redis pub/sub design uses dynamic subscribe/unsubscribe for `events:conversation:{id}`, driven by which conversation each connected agent is currently viewing. The server needs a reliable mechanism to learn when an agent opens or closes a conversation.

---

## Client → Server Message Shapes

```
{ event: "view:open",  data: { conversationId: "uuid" } }
{ event: "view:close", data: { conversationId: "uuid" } }
```

---

## Client (wsService.js)

```
function openConversation(conversationId):
  socket.send(JSON.stringify({ event: "view:open", data: { conversationId } }))

function closeConversation(conversationId):
  socket.send(JSON.stringify({ event: "view:close", data: { conversationId } }))
```

Called by the client whenever the agent navigates into or out of a conversation thread.

---

## Server WS Handler

```
if payload.event == "view:open":
  prevConvId = connectionMap[ws].activeConversationId
  if prevConvId and prevConvId != payload.data.conversationId:
    handleViewClose(ws, prevConvId)  // implicit close of previous conversation
  connectionMap[ws].activeConversationId = payload.data.conversationId
  if no other local connection is viewing payload.data.conversationId:
    redis.subscribe("events:conversation:" + payload.data.conversationId)

if payload.event == "view:close":
  handleViewClose(ws, payload.data.conversationId)

function handleViewClose(ws, conversationId):
  connectionMap[ws].activeConversationId = null
  if no other local connection is still viewing conversationId:
    redis.unsubscribe("events:conversation:" + conversationId)

// On WS disconnect: clean up active conversation subscription
socket.onclose = function():
  if connectionMap[ws].activeConversationId:
    handleViewClose(ws, connectionMap[ws].activeConversationId)
  connectionMap.delete(ws)
```

---

## Pros
- Explicit and intentional — server state directly reflects client intent
- Easy to log and debug; signal is clearly separated from data fetching

## Cons
- Client must reliably send both signals; `view:close` is missed on crash (mitigated by `ws.onclose` cleanup)
- Adds a client-side obligation that must be maintained as navigation logic evolves
