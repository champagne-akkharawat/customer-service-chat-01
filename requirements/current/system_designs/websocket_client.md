# WebSocket Client Event Handling

Selected option: **Option C — Store-Driven**. Options A and B archived to `requirements/past/websocket_client_options_a_b.md`.

The WebSocket connection is a service layer that translates incoming server events directly into state store action dispatches. Components subscribe to the store reactively and have no direct knowledge of the WS module.

Server-pushed event types:
- `conversation.new` — insert a new conversation into the appropriate inbox list(s)
- `conversation.updated` — merge partial `changes` into local conversation state
- `message.new` — append a message to the thread if the referenced conversation is currently open

---

## Store Actions

```
// store.js (actions/reducers)

action CONVERSATION_PREPEND(conversation):
  state.conversations = [conversation, ...state.conversations]

action CONVERSATION_MERGE(conversationId, changes):
  state.conversations = state.conversations.map(c =>
    c.conversationId == conversationId ? { ...c, ...changes } : c
  )
  if state.activeConversation?.conversationId == conversationId:
    state.activeConversation = { ...state.activeConversation, ...changes }

action MESSAGE_APPEND(conversationId, message):
  if state.activeConversationId == conversationId:
    state.messages = [...state.messages, message]
  // Also update lastMessage on the conversation card
  store.dispatch(CONVERSATION_MERGE(conversationId, {
    lastMessage: { preview: message.content, timestamp: message.timestamp }
  }))
```

---

## WS Service

```
// wsService.js — initialized once on login; dispatches directly to store

function initWebSocket(token):
  socket = new WebSocket("wss://host/ws?token=" + token)

  socket.onmessage = function(event):
    payload = JSON.parse(event.data)

    if payload.event == "conversation.new":
      store.dispatch(CONVERSATION_PREPEND(payload.data))

    else if payload.event == "conversation.updated":
      store.dispatch(CONVERSATION_MERGE(payload.data.conversationId, payload.data.changes))

    else if payload.event == "message.new":
      store.dispatch(MESSAGE_APPEND(payload.data.conversationId, payload.data.message))

  socket.onclose = function():
    scheduleReconnect()
```

---

## Component Usage

```
// InboxList component — no WS knowledge
conversations = store.select(state => state.conversations.filter(c => c.status == 'waiting'))
// Reactively re-renders when store.conversations changes

// ThreadView component — no WS knowledge
messages = store.select(state => state.messages)
owner    = store.select(state => state.activeConversation?.owner)
// Reactively re-renders when store changes
```

---

## Reconnection

On reconnect, re-fetch to catch any events missed during the disconnection window:

```
function reconnect():
  closeSocket()
  initWebSocket(token)
  store.dispatch(RELOAD_CONVERSATIONS())
  if store.activeConversationId:
    store.dispatch(RELOAD_MESSAGES(store.activeConversationId))
```

`fromEventId` uses the last `eventId` seen in the thread — the server returns only messages with `event_id > lastKnownEventId`, closing the gap cleanly.

---

## Pros
- Single source of truth: all state lives in the store; components are purely reactive
- WS service has one job — translate wire events to store actions
- No risk of stale listeners — components never register with the WS module
- Time-travel debugging captures every WS-triggered state change

## Cons
- Requires a state management library or a well-structured custom store
- Optimistic UI (e.g., showing a sent message immediately) requires deduplication logic when the server's `message.new` echo arrives
