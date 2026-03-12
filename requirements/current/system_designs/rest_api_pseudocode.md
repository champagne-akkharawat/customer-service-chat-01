# REST API Pseudocode

Selected option: **Option B — Layered Architecture (Handler → Service → Repository)**. Options A and C archived to `requirements/past/rest_api_pseudocode_options_a_c.md`.

---

## Layer Structure

```
Handler layer
  — Parses and validates request input
  — Calls service method
  — Maps service result to HTTP response shape
  — Handles known errors (NotFoundError → 404, ConflictError → 409, etc.)

Service layer
  — Enforces business rules (e.g., cannot take already-owned conversation)
  — Calls repository methods in a transaction when needed
  — Triggers side effects after successful mutations (SQS publish, Redis pub/sub)
  — Throws typed errors for the handler to catch

Repository layer
  — All SQL queries live here, parameterized, no business logic
  — Returns plain objects or null
```

---

## Auth Middleware (shared)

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

---

## POST /auth/login

```
// Handler
function handleLogin(request):
  body = validate({ email: required string, password: required string }, request.body)
  result = authService.login(body.email, body.password)  // throws 401 on invalid credentials
  return 200 result

// Service
function login(email, password):
  agent = agentRepo.findByEmail(email)
  if not agent or not bcrypt.verify(password, agent.passwordHash):
    throw UnauthorizedError("invalid_credentials")
  token = uuid()
  sessionRepo.create(token, { agentId: agent.agentId, fullName: agent.fullName, shortName: agent.shortName }, ttl=86400)
  return { token, agent: toAgentDto(agent) }

// Repository
function agentRepo.findByEmail(email):
  return db.queryOne("SELECT agent_id, full_name, short_name, password_hash FROM agents WHERE email = $1", email)

function sessionRepo.create(token, fields, ttl):
  redis.hset("session:" + token, fields, ttl)
```

---

## POST /auth/logout

```
// Handler
function handleLogout(request):
  [requireAuth]
  token = request.headers["Authorization"].removePrefix("Bearer ")
  authService.logout(token)
  return 204

// Service
function logout(token):
  sessionRepo.delete(token)

// Repository
function sessionRepo.delete(token):
  redis.del("session:" + token)
```

---

## GET /conversations

```
// Handler
function handleListConversations(request):
  [requireAuth]
  params = request.queryParams  // status, owned_by_agent_id, channel, search, sort
  conversations = conversationService.list(params)
  return 200 conversations.map(toConversationSummaryResponse)

// Service
function list(filters):
  return conversationRepo.findAll(filters)

// Repository
function conversationRepo.findAll(filters):
  sql = """
    SELECT c.conversation_id, c.status, ch.type as channel,
           cu.customer_id, cu.full_name as customer_full_name, cu.short_name as customer_short_name,
           a.agent_id, a.full_name as agent_full_name, a.short_name as agent_short_name,
           m.content as last_message_preview, m.created_at as last_message_at
    FROM conversations c
    JOIN channels ch ON c.channel_id = ch.channel_id
    JOIN customers cu ON c.customer_id = cu.customer_id
    LEFT JOIN agents a ON c.owner_agent_id = a.agent_id
    LEFT JOIN LATERAL (
      SELECT content, created_at FROM conversation_histories
      WHERE conversation_id = c.conversation_id
      ORDER BY created_at DESC LIMIT 1
    ) m ON true
    WHERE 1=1
  """
  args = []
  if filters.status in ['waiting', 'ongoing']:
    sql += " AND c.status = $" + nextArg; args.push(filters.status)
  if filters.owned_by_agent_id:
    sql += " AND c.owner_agent_id = $" + nextArg; args.push(filters.owned_by_agent_id)
  if filters.channel in ['LINE', 'IG', 'FB']:
    sql += " AND ch.type = $" + nextArg; args.push(filters.channel)
  if filters.search:
    sql += " AND (cu.full_name ILIKE $" + nextArg + " OR cu.short_name ILIKE $" + nextArg + ")"
    args.push("%" + filters.search + "%")
  sql += " ORDER BY m.created_at DESC NULLS LAST"
  return db.query(sql, args)
```

---

## GET /conversations/:id

```
// Handler
function handleGetConversation(request):
  [requireAuth]
  conversation = conversationService.findById(request.params.id)  // throws NotFoundError
  return 200 toConversationDetailResponse(conversation)

// Service
function findById(conversationId):
  conversation = conversationRepo.findById(conversationId)
  if not conversation: throw NotFoundError()
  return conversation

// Repository
function conversationRepo.findById(conversationId):
  return db.queryOne("""
    SELECT c.conversation_id, c.status, ch.type as channel,
           cu.customer_id, cu.full_name as customer_full_name, cu.short_name as customer_short_name,
           a.agent_id, a.full_name as agent_full_name, a.short_name as agent_short_name,
           m.content as last_message_preview, m.created_at as last_message_at
    FROM conversations c
    JOIN channels ch ON c.channel_id = ch.channel_id
    JOIN customers cu ON c.customer_id = cu.customer_id
    LEFT JOIN agents a ON c.owner_agent_id = a.agent_id
    LEFT JOIN LATERAL (
      SELECT content, created_at FROM conversation_histories
      WHERE conversation_id = c.conversation_id
      ORDER BY created_at DESC LIMIT 1
    ) m ON true
    WHERE c.conversation_id = $1
  """, conversationId)
```

---

## GET /conversations/:id/messages

```
// Handler
function handleListMessages(request):
  [requireAuth]
  messages = messageService.listByConversation(request.params.id)
  return 200 messages.map(toMessageResponse)

// Service
function listByConversation(conversationId):
  return messageRepo.findByConversation(conversationId)

// Repository
function messageRepo.findByConversation(conversationId):
  return db.query("""
    SELECT message_id, sender_type, sender_name, sender_short_name, content, created_at
    FROM conversation_histories
    WHERE conversation_id = $1
    ORDER BY created_at ASC
  """, conversationId)
```

---

## POST /conversations/:id/messages

```
// Handler
function handleSendMessage(request):
  [requireAuth]
  body = validate({ content: required string }, request.body)
  message = messageService.send(request.params.id, request.agent, body.content)  // throws NotFoundError
  return 201 toMessageResponse(message)

// Service
function send(conversationId, agent, content):
  conversation = conversationRepo.findById(conversationId)
  if not conversation: throw NotFoundError()
  message = messageRepo.insert(conversationId, agent.agentId, agent.fullName, agent.shortName, content)
  sqs.publish(OUTGOING_QUEUE, { conversationId, message })
  events.publish("events:conversation:" + conversationId, {
    event: "message.new",
    data: { conversationId, message: toMessageDto(message) }
  })
  return message

// Repository
function messageRepo.insert(conversationId, agentId, senderName, senderShortName, content):
  return db.queryOne("""
    INSERT INTO conversation_histories
      (conversation_id, sender_type, sender_agent_id, sender_name, sender_short_name, content)
    VALUES ($1, 'agent', $2, $3, $4, $5)
    RETURNING message_id, created_at
  """, conversationId, agentId, senderName, senderShortName, content)
```

---

## PUT /conversations/:id/ownership

```
// Handler
function handleOwnership(request):
  [requireAuth]
  body = validate({ action: enum('take', 'release') }, request.body)
  if body.action == 'take':
    result = conversationService.takeOwnership(request.params.id, request.agent)  // throws NotFoundError, ConflictError
  else:
    result = conversationService.releaseOwnership(request.params.id)  // throws NotFoundError
  return 200 result

// Service
function takeOwnership(conversationId, agent):
  conversation = conversationRepo.findById(conversationId)
  if not conversation: throw NotFoundError()
  if conversation.ownerAgentId and conversation.ownerAgentId != agent.agentId:
    owner = agentRepo.findById(conversation.ownerAgentId)
    throw ConflictError("already_owned", { owner: toAgentDto(owner) })
  conversationRepo.setOwner(conversationId, agent.agentId, status='ongoing')
  events.publish("events:global", {
    event: "conversation.updated",
    data: { conversationId, changes: { owner: toAgentDto(agent), status: "ongoing" } }
  })
  return { conversationId, owner: toAgentDto(agent) }

function releaseOwnership(conversationId):
  conversation = conversationRepo.findById(conversationId)
  if not conversation: throw NotFoundError()
  conversationRepo.setOwner(conversationId, null, status='waiting')
  events.publish("events:global", {
    event: "conversation.updated",
    data: { conversationId, changes: { owner: null, status: "waiting" } }
  })
  return { conversationId, owner: null }

// Repository
function conversationRepo.setOwner(conversationId, agentId, status):
  db.execute("""
    UPDATE conversations SET owner_agent_id = $1, status = $2, updated_at = now()
    WHERE conversation_id = $3
  """, agentId, status, conversationId)
```

---

## GET /customers/:id

```
// Handler
function handleGetCustomer(request):
  [requireAuth]
  customer = customerService.findById(request.params.id)  // throws NotFoundError
  return 200 toCustomerResponse(customer)

// Service
function findById(customerId):
  customer = customerRepo.findById(customerId)
  if not customer: throw NotFoundError()
  latestConv = conversationRepo.findLatestByCustomer(customerId)
  return { ...customer, conversationStatus: latestConv?.status ?? null }

// Repository
function customerRepo.findById(customerId):
  return db.queryOne("SELECT * FROM customers WHERE customer_id = $1", customerId)

function conversationRepo.findLatestByCustomer(customerId):
  return db.queryOne("""
    SELECT status FROM conversations
    WHERE customer_id = $1
    ORDER BY updated_at DESC LIMIT 1
  """, customerId)
```

---

## GET /channels

```
// Handler
function handleListChannels(request):
  [requireAuth]
  channels = channelService.list()
  return 200 channels

// Service
function list():
  return channelRepo.findAll()

// Repository
function channelRepo.findAll():
  return db.query("SELECT channel_id, name, type FROM channels ORDER BY channel_id")
```
