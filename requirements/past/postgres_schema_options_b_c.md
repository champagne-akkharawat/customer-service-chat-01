# PostgreSQL Schema — Options B & C (Archived)

**Archived:** Option A (Minimal Normalized) was selected. These options are kept for future reference.

---

## Option B: Denormalized for Read Performance

Identical to Option A but with `last_message_preview` and `last_message_at` stored directly on `conversations`. This eliminates the subquery for the conversation list endpoint, which is the highest-frequency read.

### Additional Columns on `conversations`

```sql
ALTER TABLE conversations ADD COLUMN last_message_preview TEXT;
ALTER TABLE conversations ADD COLUMN last_message_at       TIMESTAMPTZ;
```

Or included in the original `CREATE TABLE`:

```sql
CREATE TABLE conversations (
  conversation_id      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  status               TEXT NOT NULL CHECK (status IN ('waiting', 'ongoing')),
  channel_id           INT NOT NULL REFERENCES channels(channel_id),
  customer_id          UUID NOT NULL REFERENCES customers(customer_id),
  owner_agent_id       UUID REFERENCES agents(agent_id),
  last_message_preview TEXT,
  last_message_at      TIMESTAMPTZ,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

All other tables are identical to Option A.

### Update Strategy

Every time a message is inserted, the application also updates `conversations`:

```sql
UPDATE conversations
SET last_message_preview = $1,
    last_message_at      = $2,
    updated_at           = now()
WHERE conversation_id = $3;
```

This is done in the same database transaction as the message insert.

### Indexes

Same as Option A, plus:

```sql
CREATE INDEX idx_conversations_last_message_at ON conversations(last_message_at DESC);
```

### Pros
- `GET /conversations` is a single table scan with no joins for the `lastMessage` field — fast even at high row counts
- `updated_at` already tracks the most recent activity for sort=recent
- The write cost (one extra UPDATE per message) is negligible relative to the read benefit

### Cons
- Two writes per message insert instead of one — must be done in a transaction to stay consistent
- If the UPDATE is missed (e.g., bug or failed transaction), the list shows stale preview data until the next message

---

## Option C: Normalized with Ownership Audit Trail

Extends Option B with an `ownership_history` table that records every take/release ownership action. Useful for accountability, dispute resolution, and analytics on agent workload.

### Additional Table

```sql
CREATE TABLE ownership_history (
  id              BIGSERIAL PRIMARY KEY,
  conversation_id UUID NOT NULL REFERENCES conversations(conversation_id),
  agent_id        UUID REFERENCES agents(agent_id),  -- NULL when action = 'release'
  action          TEXT NOT NULL CHECK (action IN ('take', 'release')),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_ownership_history_conversation ON ownership_history(conversation_id, created_at DESC);
CREATE INDEX idx_ownership_history_agent        ON ownership_history(agent_id, created_at DESC);
```

### How It Works

Every `PUT /conversations/:id/ownership` call writes to both `conversations` (updating `owner_agent_id` and `status`) and `ownership_history` in the same transaction.

```sql
-- Example: agent takes ownership
INSERT INTO ownership_history (conversation_id, agent_id, action)
VALUES ($conversationId, $agentId, 'take');

UPDATE conversations
SET owner_agent_id = $agentId,
    status         = 'ongoing',
    updated_at     = now()
WHERE conversation_id = $conversationId;
```

All other tables and indexes are the same as Option B (last_message denormalization included).

### Pros
- Full audit trail of who owned which conversation and when, without relying on application logs
- Enables analytics queries: average ownership duration, agent throughput, handoff counts
- Consistent with Option B's read-performance benefits

### Cons
- One extra INSERT on every ownership change
- Slightly more complex transaction logic
- The audit table grows unboundedly — requires a retention/archiving policy at scale
