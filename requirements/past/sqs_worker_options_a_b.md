# Incoming SQS Worker — Archived Options A and B

Options not selected. Option C (Dedicated Ingestion Service) was chosen. See `requirements/current/system_designs/sqs_worker.md`.

---

## Option A — Flat Inline Worker

All logic lives directly in the worker loop. No shared code with the REST layer.

```
loop: poll incomingSQS
  for each sqsMessage:
    payload = parse(sqsMessage)

    customer = db.queryOne("SELECT customer_id FROM customers WHERE external_id = $1", payload.externalCustomerId)
    if not customer:
      customer = db.queryOne("INSERT INTO customers (...) VALUES (...) RETURNING customer_id", payload.customerInfo)

    conversation = db.queryOne("""
      SELECT conversation_id, status FROM conversations
      WHERE customer_id = $1 AND channel_id = $2 AND status != 'closed'
      ORDER BY created_at DESC LIMIT 1
    """, customer.customerId, payload.channelId)
    isNew = false
    if not conversation:
      conversation = db.queryOne("""
        INSERT INTO conversations (customer_id, channel_id, status)
        VALUES ($1, $2, 'waiting')
        RETURNING conversation_id
      """, customer.customerId, payload.channelId)
      isNew = true

    message = db.queryOne("""
      INSERT INTO conversation_histories (conversation_id, sender_type, content)
      VALUES ($1, 'customer', $2)
      RETURNING message_id, created_at
    """, conversation.conversationId, payload.content)

    if isNew:
      redis.publish("events:global", JSON.stringify({
        event: "conversation.new",
        data: toConversationDto(conversation, customer, message)
      }))
    else:
      redis.publish("events:conversation:" + conversation.conversationId, JSON.stringify({
        event: "message.new",
        data: { conversationId: conversation.conversationId, message: toMessageDto(message) }
      }))

    sqs.delete(sqsMessage)
```

### Pros
- Trivial to trace — everything in one place, no indirection
- No architectural dependencies; worker is fully self-contained

### Cons
- Logic is duplicated from the REST layer (customer lookup, message insertion)
- Worker and REST services can diverge over time

---

## Option B — Worker Delegates to Shared Service Layer

Worker is a thin SQS adapter. It calls the same service layer used by the REST handlers.

```
loop: poll incomingSQS
  for each sqsMessage:
    payload = parse(sqsMessage)
    ingestService.receive(payload)
    sqs.delete(sqsMessage)

// IngestService — orchestrates via shared services
function ingestService.receive(payload):
  customer = customerService.findOrCreate(payload.externalCustomerId, payload.customerInfo)
  { conversation, isNew } = conversationService.findOrCreateActive(customer.customerId, payload.channelId)
  message = messageService.recordIncoming(conversation.conversationId, payload.content)

  if isNew:
    redis.publish("events:global", JSON.stringify({
      event: "conversation.new",
      data: toConversationDto(conversation, customer, message)
    }))
  else:
    redis.publish("events:conversation:" + conversation.conversationId, JSON.stringify({
      event: "message.new",
      data: { conversationId: conversation.conversationId, message: toMessageDto(message) }
    }))
```

Shared service methods used:
- `customerService.findOrCreate` — looks up by `external_id`, inserts if missing
- `conversationService.findOrCreateActive` — finds open conversation for customer+channel, creates if none
- `messageService.recordIncoming` — inserts a `sender_type='customer'` row into `conversation_histories`

### Pros
- Business logic (customer lookup, message insertion) lives once — no duplication
- Services are independently testable

### Cons
- REST services are designed around agent actions; adapting them to cover customer ingestion can produce awkward shared interfaces
- Changes to shared services may have unintended effects on both code paths
