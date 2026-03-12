# Incoming SQS Worker Design

Selected option: **Option C — Dedicated Ingestion Service**. Options A and B archived to `requirements/past/sqs_worker_options_a_b.md`.

Each incoming SQS message represents a customer-sent message from an external channel (LINE/IG/FB), pre-unified by an upstream service.

Payload shape assumed: `{ externalCustomerId, channelId, customerInfo, content }`

---

## Worker Loop

```
loop: poll incomingSQS
  for each sqsMessage:
    payload = parse(sqsMessage)
    ingestService.receive(payload)
    sqs.delete(sqsMessage)
```

---

## IngestService

Owns the full customer-initiated message lifecycle. REST services remain focused on agent actions only.

```
function ingestService.receive(payload):
  customer = ingestRepo.findOrCreateCustomer(payload.externalCustomerId, payload.customerInfo)
  { conversation, isNew } = ingestRepo.findOrCreateConversation(customer.customerId, payload.channelId)
  message = ingestRepo.insertMessage(conversation.conversationId, payload.content)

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

---

## IngestRepo

Queries tailored to ingestion — not shared with REST repositories.

```
function ingestRepo.findOrCreateCustomer(externalId, info):
  row = db.queryOne("SELECT * FROM customers WHERE external_id = $1", externalId)
  if row: return row
  return db.queryOne("INSERT INTO customers (...) VALUES (...) RETURNING *", info)

function ingestRepo.findOrCreateConversation(customerId, channelId):
  row = db.queryOne("""
    SELECT * FROM conversations
    WHERE customer_id = $1 AND channel_id = $2 AND status != 'closed'
    ORDER BY created_at DESC LIMIT 1
  """, customerId, channelId)
  if row: return { conversation: row, isNew: false }
  row = db.queryOne("""
    INSERT INTO conversations (customer_id, channel_id, status)
    VALUES ($1, $2, 'waiting')
    RETURNING *
  """, customerId, channelId)
  return { conversation: row, isNew: true }

function ingestRepo.insertMessage(conversationId, content):
  return db.queryOne("""
    INSERT INTO conversation_histories (conversation_id, sender_type, content)
    VALUES ($1, 'customer', $2)
    RETURNING *
  """, conversationId, content)
```

---

## Pros
- Clean separation — agent actions and customer ingestion are distinct code paths that evolve independently
- `IngestService` is purpose-built; no interface compromises to satisfy two callers

## Cons
- More code overall; `ingestRepo` overlaps with some queries already in `conversationRepo` and `messageRepo`
