# REST API Pseudocode — Archived Options A and C

Options not selected. Option B (Layered Architecture) was chosen. See `requirements/current/system_designs/rest_api_pseudocode.md`.

---

## Option A: Flat Handlers

Each endpoint is a self-contained function. Database queries, business logic, and side effects are written inline. No service or repository layer. Simplest to read and trace.

### Auth middleware (shared)

```
function requireAuth(request):
  token = request.headers["Authorization"].removePrefix("Bearer ")
  if not token:
    return 401 { error: "unauthorized" }
  agent = redis.hgetall("session:" + token)
  if not agent:
    return 401 { error: "unauthorized" }
  request.agent = agent
  next()
```

### POST /auth/login

```
body = parse(request.body)  // { email, password }
if missing(body.email, body.password):
  return 400 { error: "bad_request" }

row = db.queryOne(
  "SELECT agent_id, full_name, short_name, password_hash FROM agents WHERE email = $1",
  body.email
)
if not row or not bcrypt.verify(body.password, row.password_hash):
  return 401 { error: "invalid_credentials" }

token = uuid()
redis.hset("session:" + token, {
  agentId:   row.agent_id,
  fullName:  row.full_name,
  shortName: row.short_name
}, ttl=86400)

return 200 {
  token: token,
  agent: { agentId: row.agent_id, fullName: row.full_name, shortName: row.short_name }
}
```

### POST /auth/logout

```
[requireAuth]
token = request.headers["Authorization"].removePrefix("Bearer ")
redis.del("session:" + token)
return 204
```

### GET /conversations

```
[requireAuth]
params = request.queryParams  // status, owned_by_agent_id, channel, search, sort

sql = """
  SELECT c.conversation_id, c.status, c.channel, c.last_message_preview, c.last_message_at,
         cu.customer_id, cu.full_name as customer_full_name, cu.short_name as customer_short_name,
         a.agent_id, a.full_name as agent_full_name, a.short_name as agent_short_name
  FROM conversations c
  JOIN customers cu ON c.customer_id = cu.customer_id
  LEFT JOIN agents a ON c.owner_agent_id = a.agent_id
  WHERE 1=1
"""
args = []

if params.status in ['waiting', 'ongoing']:
  sql += " AND c.status = $" + nextArg; args.push(params.status)
if params.owned_by_agent_id:
  sql += " AND c.owner_agent_id = $" + nextArg; args.push(params.owned_by_agent_id)
if params.channel in ['LINE', 'IG', 'FB']:
  sql += " AND c.channel = $" + nextArg; args.push(params.channel)
if params.search:
  sql += " AND (cu.full_name ILIKE $" + nextArg + " OR cu.short_name ILIKE $" + nextArg + ")"
  args.push("%" + params.search + "%")

sql += " ORDER BY c.last_message_at DESC NULLS LAST"

rows = db.query(sql, args)
return 200 rows.map(toConversationSummary)
```

### GET /conversations/:id

```
[requireAuth]
row = db.queryOne(
  "SELECT ... FROM conversations c JOIN customers cu ... LEFT JOIN agents a ... WHERE c.conversation_id = $1",
  request.params.id
)
if not row: return 404 { error: "not_found" }
return 200 toConversationDetail(row)
```

### GET /conversations/:id/messages

```
[requireAuth]
sql = """
  SELECT m.message_id, m.sender_type, m.content, m.created_at,
         a.full_name, a.short_name
  FROM conversation_histories m
  LEFT JOIN agents a ON m.sender_agent_id = a.agent_id
  WHERE m.conversation_id = $1
  ORDER BY m.created_at ASC
"""
rows = db.query(sql, [request.params.id])
return 200 rows.map(toMessage)
```

### POST /conversations/:id/messages

```
[requireAuth]
body = parse(request.body)  // { content }
if not body.content: return 400 { error: "bad_request" }

conversation = db.queryOne("SELECT conversation_id FROM conversations WHERE conversation_id = $1", request.params.id)
if not conversation: return 404 { error: "not_found" }

message = db.queryOne("""
  INSERT INTO conversation_histories (conversation_id, sender_type, sender_agent_id, content)
  VALUES ($1, 'agent', $2, $3)
  RETURNING message_id, created_at
""", request.params.id, request.agent.agentId, body.content)

db.execute("""
  UPDATE conversations SET last_message_preview = $1, last_message_at = $2, updated_at = now()
  WHERE conversation_id = $3
""", body.content, message.created_at, request.params.id)

sqs.publish(OUTGOING_QUEUE, { conversationId: request.params.id, message })
redis.publish("chat:events", JSON.stringify({ event: "message.new", data: { conversationId: request.params.id, message: toMessage(message, request.agent) } }))

return 201 toMessage(message, request.agent)
```

### PUT /conversations/:id/ownership

```
[requireAuth]
body = parse(request.body)  // { action: "take" | "release" }
if body.action not in ['take', 'release']: return 400 { error: "bad_request" }

row = db.queryOne("SELECT conversation_id, owner_agent_id FROM conversations WHERE conversation_id = $1", request.params.id)
if not row: return 404 { error: "not_found" }

if body.action == 'take':
  if row.owner_agent_id and row.owner_agent_id != request.agent.agentId:
    owner = db.queryOne("SELECT agent_id, full_name, short_name FROM agents WHERE agent_id = $1", row.owner_agent_id)
    return 409 { error: "already_owned", owner: toAgent(owner) }
  db.execute("UPDATE conversations SET owner_agent_id = $1, status = 'ongoing', updated_at = now() WHERE conversation_id = $2", request.agent.agentId, request.params.id)
  newOwner = { agentId: request.agent.agentId, fullName: request.agent.fullName, shortName: request.agent.shortName }

if body.action == 'release':
  db.execute("UPDATE conversations SET owner_agent_id = NULL, status = 'waiting', updated_at = now() WHERE conversation_id = $1", request.params.id)
  newOwner = null

redis.publish("chat:events", JSON.stringify({ event: "conversation.updated", data: { conversationId: request.params.id, changes: { owner: newOwner, status: body.action == 'take' ? 'ongoing' : 'waiting' } } }))

return 200 { conversationId: request.params.id, owner: newOwner }
```

### GET /customers/:id

```
[requireAuth]
row = db.queryOne("SELECT * FROM customers WHERE customer_id = $1", request.params.id)
if not row: return 404 { error: "not_found" }

conv = db.queryOne("SELECT status FROM conversations WHERE customer_id = $1 ORDER BY updated_at DESC LIMIT 1", request.params.id)
return 200 { ...toCustomer(row), conversationStatus: conv?.status ?? null }
```

### GET /channels

```
[requireAuth]
rows = db.query("SELECT channel_id, name, type FROM channels ORDER BY channel_id")
return 200 rows
```

---

## Option C: Layered with Domain Events

Extends Option B. Instead of services calling `sqs.publish()` and `redis.publish()` directly, mutations emit named domain events. Side effects (outgoing SQS, Redis pub/sub broadcast) are registered as handlers for those events. This decouples the core mutation logic from its side effects.

### Domain event flow

```
mutation occurs (e.g., message inserted)
  → service emits domain event: domainEvents.emit("message.saved", { conversationId, message, agent })

registered handlers fire:
  handler: broadcastMessageNew   → redis.publish("chat:events", ...)
  handler: publishToOutgoingQueue → sqs.publish(OUTGOING_QUEUE, ...)
```

### Example: POST /conversations/:id/messages

```
// Service
function send(conversationId, agent, content):
  conversation = conversationRepo.findById(conversationId)
  if not conversation: throw NotFoundError()
  message = messageRepo.insert(conversationId, agent.agentId, content)
  conversationRepo.updateLastMessage(conversationId, content, message.createdAt)
  domainEvents.emit("message.saved", { conversationId, message, agent })
  return message

// Side-effect handlers (registered at app startup)
domainEvents.on("message.saved", function(payload):
  redis.publish("chat:events", JSON.stringify({
    event: "message.new",
    data: { conversationId: payload.conversationId, message: toMessageDto(payload.message, payload.agent) }
  }))
)

domainEvents.on("message.saved", function(payload):
  sqs.publish(OUTGOING_QUEUE, { conversationId: payload.conversationId, message: payload.message })
)
```

### Example: PUT /conversations/:id/ownership

```
// Service
function takeOwnership(conversationId, agent):
  conversation = conversationRepo.findById(conversationId)
  if not conversation: throw NotFoundError()
  if conversation.ownerAgentId and conversation.ownerAgentId != agent.agentId:
    owner = agentRepo.findById(conversation.ownerAgentId)
    throw ConflictError("already_owned", { owner })
  conversationRepo.setOwner(conversationId, agent.agentId, status='ongoing')
  domainEvents.emit("ownership.taken", { conversationId, agent })
  return { conversationId, owner: toAgentDto(agent) }

domainEvents.on("ownership.taken", function(payload):
  redis.publish("chat:events", JSON.stringify({
    event: "conversation.updated",
    data: { conversationId: payload.conversationId, changes: { owner: toAgentDto(payload.agent), status: "ongoing" } }
  }))
)
```

### Pros
- Core mutation logic has no knowledge of messaging infrastructure — easier to test in isolation
- Adding a new side effect (e.g., send email notification) requires only registering a new handler, not modifying service code
- Clear audit point: all outbound side effects are in one place per event type

### Cons
- Indirect control flow — a reader must look in two places (service + handlers) to understand what happens on a mutation
- If a handler throws, the mutation may have already been committed — requires careful error handling and idempotency design
- Overkill for a small codebase with few side effects
