# PostgreSQL Schema

Selected option: **Option A — Minimal Normalized**. Options B and C archived to `requirements/past/postgres_schema_options_b_c.md`.

**Multi-conversation model:** A customer can have multiple conversations, each on a different channel. `channel_id` belongs on `conversations`, not on `customers`.

**`conversationStatus` on customer profile:** Derived at query time from the customer's most recent conversation — not stored on the customer row.

---

## Tables

```sql
CREATE TABLE agents (
  agent_id      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  full_name     TEXT NOT NULL,
  short_name    TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE channels (
  channel_id  SERIAL PRIMARY KEY,
  name        TEXT NOT NULL,
  type        TEXT NOT NULL CHECK (type IN ('LINE', 'IG', 'FB'))
);

CREATE TABLE customers (
  customer_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name   TEXT NOT NULL,
  short_name  TEXT NOT NULL,
  phone       TEXT,
  email       TEXT,
  location    TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- channel_id is on conversations, not customers.
-- A customer may have conversations on multiple channels.

CREATE TABLE conversations (
  conversation_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  status          TEXT NOT NULL CHECK (status IN ('waiting', 'ongoing')),
  channel_id      INT NOT NULL REFERENCES channels(channel_id),
  customer_id     UUID NOT NULL REFERENCES customers(customer_id),
  owner_agent_id  UUID REFERENCES agents(agent_id),  -- NULL when waiting
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE conversation_histories (
  message_id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id   UUID NOT NULL REFERENCES conversations(conversation_id),
  sender_type       TEXT NOT NULL CHECK (sender_type IN ('agent', 'customer')),
  sender_agent_id   UUID REFERENCES agents(agent_id),  -- NULL when sender_type = 'customer'
  sender_name       TEXT NOT NULL,
  sender_short_name TEXT NOT NULL,
  content           TEXT NOT NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- sender_name / sender_short_name are denormalized at write time so message history
-- remains readable even if the agent or customer record is later modified.
```

---

## Indexes

```sql
CREATE INDEX idx_conversations_status        ON conversations(status);
CREATE INDEX idx_conversations_owner         ON conversations(owner_agent_id);
CREATE INDEX idx_conversations_channel       ON conversations(channel_id);
CREATE INDEX idx_conversations_updated_at    ON conversations(updated_at DESC);
CREATE INDEX idx_conversation_histories_conversation ON conversation_histories(conversation_id, created_at DESC);
```

---

## Notes

### GET /conversations — lastMessage

`lastMessage` (preview + timestamp) is not stored on `conversations` in this option. It must be fetched via a subquery or lateral join on `conversation_histories`:

```sql
SELECT c.*,
       m.content     AS last_message_preview,
       m.created_at  AS last_message_at
FROM conversations c
LEFT JOIN LATERAL (
  SELECT content, created_at
  FROM conversation_histories
  WHERE conversation_id = c.conversation_id
  ORDER BY created_at DESC
  LIMIT 1
) m ON true
WHERE ...
ORDER BY m.created_at DESC NULLS LAST;
```

If list query performance becomes a concern, promote to Option B (add `last_message_preview` / `last_message_at` columns directly on `conversations`).

### GET /customers/:id — conversationStatus

Derived at query time:

```sql
SELECT status
FROM conversations
WHERE customer_id = $customerId
ORDER BY updated_at DESC
LIMIT 1;
```
