# Backend Requirements

## REST API

### Session / Agent Identity

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/auth/login` | Authenticate an agent. Body: `{ email, password }`. Returns agent identity and session token |
| `POST` | `/auth/logout` | Log the current agent out |

### Conversation Lists

| Method | Path | Query Params | Purpose |
|---|---|---|---|
| `GET` | `/conversations` | `status=waiting\|ongoing\|all`, `assignee=me`, `channel=LINE\|IG\|FB`, `search=<string>`, `sort=recent` | Fetch conversation lists; each item includes an `owner` field (`{ agentId, initials, name }` or `null`) |

### Conversation Thread

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/conversations/:id/messages` | Load the message thread for a selected conversation |
| `POST` | `/conversations/:id/messages` | Send a reply |

### Conversation Ownership

| Method | Path | Purpose |
|---|---|---|
| `PUT` | `/conversations/:id/ownership` | Set or release ownership. Body: `{ action: "take" \| "release" }`. Returns `409 Conflict` if another agent already owns it |

### Customer Info

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/customers/:id` | Load customer profile — name, handle, channel, phone, email, location, conversation status |

### Connected Channels

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/channels` | Return the list of connected channels to populate the filter chips |

---

## WebSocket Events

### Server → Client

| Event | Payload | Purpose |
|---|---|---|
| `conversation.new` | `{ conversation }` | A new conversation arrives — insert into Waiting list |
| `conversation.updated` | `{ conversationId, changes }` | Any state change to a conversation (status, ownership, latest message, etc.) — client merges `changes` into local state and re-renders |
