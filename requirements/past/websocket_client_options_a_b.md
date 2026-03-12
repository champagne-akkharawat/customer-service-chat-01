# WebSocket Client Event Handling — Options A & B (Archived)

**Archived:** Option C (Store-Driven) was selected. These options are kept for future reference.

---

## Option A: Centralized Switch Dispatcher

A single WebSocket `onmessage` handler uses a switch statement to dispatch each event type to a dedicated update function. The update functions mutate shared state (a global store object or equivalent) and trigger re-renders. All WS logic lives in one file.

### Connection setup

```
// ws.js — opened once on login, closed on logout

let socket = null
let store = null  // reference to shared state, passed in on init

function initWebSocket(token, appStore):
  store = appStore
  socket = new WebSocket("wss://host/ws?token=" + token)

  socket.onopen = function():
    console.log("WS connected")

  socket.onmessage = function(event):
    payload = JSON.parse(event.data)
    dispatch(payload)

  socket.onclose = function():
    scheduleReconnect()

  socket.onerror = function(err):
    console.error("WS error", err)

function dispatch(payload):
  switch payload.event:
    case "conversation.new":
      handleConversationNew(payload.data)
    case "conversation.updated":
      handleConversationUpdated(payload.data)
    case "message.new":
      handleMessageNew(payload.data)
    default:
      console.warn("Unknown WS event:", payload.event)
```

### Event handlers

```
function handleConversationNew(data):
  // data: { conversationId, status, channel, customer, owner, lastMessage }
  store.conversations.prepend(data)

function handleConversationUpdated(data):
  // data: { conversationId, changes: { status?, owner?, lastMessage? } }
  existing = store.conversations.findById(data.conversationId)
  if not existing: return
  store.conversations.merge(data.conversationId, data.changes)

function handleMessageNew(data):
  // data: { conversationId, message }
  if store.activeConversationId == data.conversationId:
    store.messages.append(data.conversationId, data.message)
  store.conversations.merge(data.conversationId, {
    lastMessage: { preview: data.message.content, timestamp: data.message.timestamp }
  })
```

### Pros
- All WS logic is in one file — easy to find, read, and trace
- No abstraction overhead; straightforward to add a new event type (add a case)
- Explicit data flow: event → handler → store mutation

### Cons
- The dispatcher file grows as more event types are added
- Components that need to react to specific events must poll the store or use reactivity — there is no per-component subscription to individual event types
- Testing requires simulating full `onmessage` calls against a mock store

---

## Option B: Event Registry (Listener Pattern)

The WS module maintains a map of `eventType → [handler functions]`. Components or modules register handlers on mount and deregister on unmount. The WS module dispatches to registered handlers. This decouples the WS module from any specific handler logic.

### WS module

```
// ws.js

const listeners = new Map()  // eventType → Set<Function>

function on(eventType, handler):
  if not listeners.has(eventType):
    listeners.set(eventType, new Set())
  listeners.get(eventType).add(handler)

function off(eventType, handler):
  listeners.get(eventType)?.delete(handler)

function initWebSocket(token):
  socket = new WebSocket("wss://host/ws?token=" + token)
  socket.onmessage = function(event):
    payload = JSON.parse(event.data)
    handlers = listeners.get(payload.event) ?? []
    for handler in handlers:
      handler(payload.data)
```

### Registration at component/module level

```
// InboxList component
onMount():
  ws.on("conversation.new",     onConversationNew)
  ws.on("conversation.updated", onConversationUpdated)

onUnmount():
  ws.off("conversation.new",     onConversationNew)
  ws.off("conversation.updated", onConversationUpdated)

function onConversationNew(data):
  localConversations.prepend(data)

function onConversationUpdated(data):
  localConversations.merge(data.conversationId, data.changes)

// ThreadView component
onMount():
  ws.on("message.new",          onMessageNew)
  ws.on("conversation.updated", onOwnershipChanged)

onUnmount():
  ws.off("message.new",         onMessageNew)
  ws.off("conversation.updated", onOwnershipChanged)

function onMessageNew(data):
  if data.conversationId == currentConversationId:
    messages.append(data.message)
```

### Pros
- WS module has no knowledge of application state or components — purely a delivery mechanism
- Components are responsible for their own subscriptions — co-located with the UI logic that uses them
- Easy to add listeners without touching the WS module

### Cons
- Must remember to deregister handlers on unmount; forgotten deregistration causes stale handlers to fire after a component is gone (memory leak, potential state corruption)
- Multiple components may handle the same event independently — risk of inconsistent updates if they maintain separate copies of the same data
- Harder to reason about global state: the effect of an event is spread across multiple component files
