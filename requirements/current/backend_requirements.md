# Backend Requirements

---

## Common

### Authorization
All endpoints except `POST /auth/login` require a Bearer token in the `Authorization` header:
```
Authorization: Bearer <token>
```
The WebSocket connection is authenticated by passing the token as a query parameter on connect:
```
wss://host/ws?token=<token>
```

### Common Error Responses

| Status | When |
|---|---|
| `400 Bad Request` | Malformed request body or invalid query params |
| `401 Unauthorized` | Missing, invalid, or expired token |
| `404 Not Found` | Requested resource does not exist |
| `409 Conflict` | State conflict (see specific endpoint) |

All error responses share this shape:
```json
{
  "error": "string"
}
```

---

## REST API

### Session / Agent Identity

#### `POST /auth/login`
Authenticate an agent and store identity in client-side state.

**Request**
```json
{
  "email": "string",
  "password": "string"
}
```

**Response `200`**
```json
{
  "token": "string",
  "agent": {
    "agentId": "uuid",
    "fullName": "string",
    "shortName": "string"
  }
}
```

**Response `401`**
```json
{
  "error": "invalid_credentials"
}
```

---

#### `POST /auth/logout`
Invalidate the current session token.

**Request** — none (token passed via `Authorization` header)

**Response `204`** — no body

---

### Conversation Lists

#### `GET /conversations`

**Query params**

| Param | Type | Required | Description |
|---|---|---|---|
| `status` | string | No | `waiting` \| `ongoing` \| `all` |
| `owned_by_agent_id` | uuid | No | Filter to conversations owned by the given agent |
| `channel` | string | No | `LINE` \| `IG` \| `FB` |
| `search` | string | No | Free text — matched against customer name and info |
| `sort` | string | No | `recent` (default) |

**Response `200`**
```json
[
  {
    "conversationId": "uuid",
    "status": "waiting | ongoing",
    "channel": "LINE | IG | FB",
    "customer": {
      "customerId": "uuid",
      "fullName": "string",
      "shortName": "string"
    },
    "owner": {
      "agentId": "uuid",
      "fullName": "string",
      "shortName": "string"
    },
    "lastMessage": {
      "preview": "string",
      "timestamp": "ISO 8601 string"
    }
  }
]
```
> `owner` is `null` for conversations in the Waiting state.

---

### Conversation Detail

#### `GET /conversations/:id`
Fetch full metadata for a single conversation.

**Response `200`**
```json
{
  "conversationId": "uuid",
  "status": "waiting | ongoing",
  "channel": "LINE | IG | FB",
  "customer": {
    "customerId": "uuid",
    "fullName": "string",
    "shortName": "string"
  },
  "owner": {
    "agentId": "uuid",
    "fullName": "string",
    "shortName": "string"
  },
  "lastMessage": {
    "preview": "string",
    "timestamp": "ISO 8601 string"
  }
}
```
> `owner` is `null` when the conversation has no owner.

---

### Conversation Thread

#### `GET /conversations/:id/messages`

**Query params**

| Param | Type | Required | Description |
|---|---|---|---|
| `from_event_id` | int | No | Return messages with `eventId` ≥ this value |
| `to_event_id` | int | No | Return messages with `eventId` ≤ this value |

**Response `200`**
```json
[
  {
    "messageId": "uuid",
    "eventId": "int",
    "sender": {
      "type": "agent | customer",
      "fullName": "string",
      "shortName": "string"
    },
    "content": "string",
    "timestamp": "ISO 8601 string"
  }
]
```

---

#### `POST /conversations/:id/messages`
Send a reply in the conversation. The backend writes the message to the database and publishes it to the **outgoing SQS queue** for downstream delivery to the channel. It does not call the channel API directly.

> **Incoming messages** (from customers on any channel) are not received via a REST endpoint — they arrive pre-processed and unified from an **incoming SQS queue** consumed by a background worker.

**Request**
```json
{
  "content": "string"
}
```

**Response `201`**
```json
{
  "messageId": "uuid",
  "eventId": "int",
  "sender": {
    "type": "agent",
    "fullName": "string",
    "shortName": "string"
  },
  "content": "string",
  "timestamp": "ISO 8601 string"
}
```

---

### Conversation Ownership

#### `PUT /conversations/:id/ownership`

**Request**
```json
{
  "action": "take | release"
}
```

**Response `200`**
```json
{
  "conversationId": "uuid",
  "owner": {
    "agentId": "uuid",
    "fullName": "string",
    "shortName": "string"
  }
}
```
> `owner` is `null` when `action` is `"release"`.

**Response `409 Conflict`** — returned when `action` is `"take"` and another agent already owns the conversation
```json
{
  "error": "already_owned",
  "owner": {
    "agentId": "uuid",
    "fullName": "string",
    "shortName": "string"
  }
}
```

---

### Customer Info

#### `GET /customers/:id`

**Response `200`**
```json
{
  "customerId": "uuid",
  "fullName": "string",
  "shortName": "string",
  "channel": "LINE | IG | FB",
  "phone": "string | null",
  "email": "string | null",
  "location": "string | null",
  "conversationStatus": "waiting | ongoing"
}
```

---

### Connected Channels

#### `GET /channels`

**Response `200`**
```json
[
  {
    "channelId": "int",
    "name": "string",
    "type": "LINE | IG | FB"
  }
]
```

---

## WebSocket Events

All events share a common envelope:
```json
{
  "event": "string",
  "data": {}
}
```

### Server → Client

#### `conversation.new`
A new conversation has been created. The client should insert it into the appropriate list based on its `status`.

```json
{
  "event": "conversation.new",
  "data": {
    "conversationId": "uuid",
    "status": "waiting | ongoing",
    "channel": "LINE | IG | FB",
    "customer": {
      "customerId": "uuid",
      "fullName": "string",
      "shortName": "string"
    },
    "owner": {
      "agentId": "uuid",
      "fullName": "string",
      "shortName": "string"
    },
    "lastMessage": {
      "preview": "string",
      "timestamp": "ISO 8601 string"
    }
  }
}
```
> `owner` is `null` when `status` is `"waiting"`.

---

#### `conversation.updated`
Any state change to a conversation. The client merges the `changes` partial object into its local state and re-renders. All fields in `changes` are optional — only changed fields are included.

```json
{
  "event": "conversation.updated",
  "data": {
    "conversationId": "uuid",
    "changes": {
      "status": "waiting | ongoing",
      "owner": {
        "agentId": "uuid",
        "fullName": "string",
        "shortName": "string"
      },
      "lastMessage": {
        "preview": "string",
        "timestamp": "ISO 8601 string"
      }
    }
  }
}
```
> `owner` may be `null` to indicate ownership was released. Any field absent from `changes` must be treated as unchanged by the client.

---

#### `message.new`
A new message has arrived in a conversation. The client should append it to the thread if that conversation is currently open.

```json
{
  "event": "message.new",
  "data": {
    "conversationId": "uuid",
    "message": {
      "messageId": "uuid",
      "eventId": "int",
      "sender": {
        "type": "agent | customer",
        "fullName": "string",
        "shortName": "string"
      },
      "content": "string",
      "timestamp": "ISO 8601 string"
    }
  }
}
```
