# lastMessage Propagation Design

Selected option: **Option A — Dual Publish: message.new + conversation.updated**. Options B and C archived to `requirements/past/last_message_propagation_options_b_c.md`.

**Problem:** `message.new` is published to `events:conversation:{id}`, received only by server instances with that conversation open. Agents viewing the conversation list on other instances never see `lastMessage` update in real time.

---

## Publish Logic

On every new message (from agent via REST or from customer via SQS worker), publish two Redis events after inserting the message:

```
// In messageService.send and ingestService.receive, after inserting the message:

redis.publish("events:conversation:" + conversationId, JSON.stringify({
  event: "message.new",
  data: { conversationId, message: toMessageDto(message, sender) }
}))

redis.publish("events:global", JSON.stringify({
  event: "conversation.updated",
  data: {
    conversationId,
    changes: { lastMessage: { preview: content, timestamp: message.createdAt } }
  }
}))
```

---

## Client Behaviour

No client changes needed. The client already handles `conversation.updated` via `CONVERSATION_MERGE`.

Clients with the conversation open will apply `CONVERSATION_MERGE` twice — once from the global `conversation.updated` event and once internally from `MESSAGE_APPEND`. Merging the same `lastMessage` twice is idempotent, so there is no functional issue.

---

## Pros
- All clients always see the current `lastMessage` in real time
- Reuses existing `conversation.updated` event type and `CONVERSATION_MERGE` client handler — no new protocol needed

## Cons
- Every new message produces two Redis publishes
- Clients with the conversation open receive a redundant `CONVERSATION_MERGE` (harmless but slightly wasteful)
