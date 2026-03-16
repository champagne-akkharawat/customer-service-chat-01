# Redis Pub/Sub Partitioning: Conversation-Scoped vs BU-Scoped

## Assumed Context

A new table `business_units` is introduced. Key rules:

- An agent may belong to **multiple** BUs.
- Every **message** belongs to exactly **one** BU (inherited from its conversation's BU membership).
- An agent may **always** see all messages from their BUs — not just when they have a conversation open.
- An agent may **never** see messages outside their BUs.

The two candidate Redis channel schemes for `message.new` delivery:

| Scheme | Channel pattern |
|---|---|
| **A — Conversation-scoped** | `events:conversation:{conversation_id}` (current) |
| **B — BU-scoped** | `events:bu:{bu_id}` |

---

## 1. Subscription Lifecycle

### A — Conversation-scoped (current)

Subscription is **dynamic**: the Hub subscribes to a conversation channel only while at
least one local agent has that conversation open, and unsubscribes when the last viewer
closes it.

```
agent opens conversation  → view:open  → Hub: SUBSCRIBE events:conversation:{id}  (if first viewer)
agent closes conversation → view:close → Hub: UNSUBSCRIBE events:conversation:{id} (if last viewer)
agent disconnects abruptly           → Hub: same decrement path via unregister()
```

The Hub must maintain a reference-count map (`convSubs`) and handle edge cases
(abrupt disconnect, concurrent open/close race).

### B — BU-scoped

Subscription is **static per session**: on WebSocket connection, the Hub looks up the
agent's BU memberships and subscribes to all relevant BU channels. Subscriptions persist
for the lifetime of the connection; no view:open / view:close mechanism is needed for
message routing.

```
agent connects → Hub: for each bu_id in agent.bus → SUBSCRIBE events:bu:{bu_id}
agent disconnects → Hub: UNSUBSCRIBE all agent BU channels (if no other local agent in that BU)
```

The Hub still needs a ref-count per BU channel (multiple agents from the same BU may be
connected to the same instance), but the count changes only on connect/disconnect — far
less frequently than on every conversation open/close.

**Winner: B** — significantly simpler lifecycle; removes the entire `convSubs` + `view:open`/`view:close` subsystem.

---

## 2. Number of Active Redis Channels

### A — Conversation-scoped

One channel per **actively viewed** conversation across all hub instances. In a system
with 200 concurrent agents each viewing a different conversation, that is up to 200
active Redis subscriptions per hub instance (or up to 200 distinct channels across the
cluster, with each only on the instance(s) viewing it).

In a high-conversation-volume system (thousands of open conversations), the number of
channels Redis must track can grow large if many are viewed simultaneously. SUBSCRIBE/
UNSUBSCRIBE churn is proportional to conversation open/close rate.

### B — BU-scoped

One channel per **BU**. If the business has 10 BUs, Redis has at most 10 pub/sub
channels for messages, regardless of how many conversations or agents exist. The channel
count is determined by organizational structure, not by user activity.

**Winner: B** — far fewer channels; near-zero Redis metadata churn; predictable at scale.

---

## 3. Delivery Precision

### A — Conversation-scoped

Surgical: `message.new` on `events:conversation:{id}` is delivered only to hub instances
(and within them, only to agents) that have that specific conversation open. An agent
reading a different conversation receives nothing.

### B — BU-scoped

Broad: `message.new` on `events:bu:{bu_id}` is delivered to **all** agents in that BU,
regardless of which conversation (if any) they currently have open.

Consequences for the frontend:
- The frontend will now receive `message.new` events for conversations it did not
  explicitly open.
- It must decide what to do with each: update the conversation list preview, increment
  an unread badge, or silently discard if the conversation is not in the store.
- If the agent does have that conversation open, render the message in the thread as
  before.

This is additional frontend work, but it also **unlocks features** that are impossible
with Scheme A without a separate mechanism:
- Real-time "new message" badges on conversation cards in the inbox list.
- Live "last message" preview updates on the conversation list without polling.
- Toast/notification for messages arriving in unviewed conversations.

**Winner: depends on product goals.**
- If the product only needs in-conversation real-time delivery: A is sufficient and
  cleaner.
- If the product needs any real-time awareness outside the open conversation (badges,
  previews, notifications): B is necessary, or A requires a second mechanism layered on
  top.

Given the stated requirement ("agent can always view all messages from their BU"), B
is the correct model.

---

## 4. Alignment With the Access Control Model

### A — Conversation-scoped

The delivery unit (conversation) does not match the access control boundary (BU). An
agent can only receive `message.new` for conversations they explicitly open, but the
business rule is that they are entitled to all messages in their BU. Scheme A
under-delivers relative to the requirement: an agent would miss messages for conversations
they haven't opened. Closing this gap requires either:
- The client polling for new messages across all BU conversations, or
- A second Redis channel (e.g., `events:global` carrying all `message.new` events — but
  that removes isolation entirely), or
- A new per-BU always-on channel anyway.

### B — BU-scoped

The delivery unit (BU) exactly matches the access control boundary. Every message
published to `events:bu:{bu_id}` reaches every agent in that BU. No gaps, no polling
needed.

**Winner: B** — the channel boundary is the correct semantic unit for this access model.

---

## 5. Security / Information Isolation

### A — Conversation-scoped

Isolation is implicit and incidental: agents only receive messages for conversations they
open, but there is no BU membership check at subscribe time in the current implementation.
Any agent could theoretically send `view:open` for a conversation outside their BU and
receive its messages (if the Hub does not validate BU membership at that point).

Adding BU enforcement requires adding an authorization check in `handleViewOpen`.

### B — BU-scoped

Isolation is explicit and enforced at subscribe time: the Hub resolves the agent's BU
memberships from the session/DB on connection and subscribes only to those BU channels.
An agent cannot receive messages from a BU they do not belong to, because their
connection is never subscribed to that channel.

**Winner: B** — BU isolation is structurally enforced rather than relying on client
behavior.

---

## 6. Backend Complexity

### A — Conversation-scoped

Requires:
- `convSubs map[string]int` with concurrent-safe access (mutex).
- `handleViewOpen` / `handleViewClose` / `unregister` paths all touching `convSubs`.
- Client must reliably send `view:open` / `view:close`; Hub must handle abrupt disconnects.
- Dynamic `SUBSCRIBE` / `UNSUBSCRIBE` Redis round-trips on every conversation open/close.

### B — BU-scoped

Requires:
- At connection time: one DB (or session-cache) lookup to get agent's BU IDs.
- `buSubs map[string]int` ref-count (simpler: changes only on connect/disconnect).
- No `view:open` / `view:close` needed for message routing.
- `broadcastBU(buId, payload)` fans out to all connections whose BU set includes `buId`.

The connection struct needs a `buIDs []string` field instead of `activeConversationID *string`.

**Winner: B** — significantly simpler Hub logic; eliminates the entire dynamic subscription
lifecycle.

---

## 7. Frontend Complexity

### A — Conversation-scoped

- Client must send `view:open` on conversation open, `view:close` on close.
- Receives only messages for the open conversation → simple rendering.
- No real-time updates for unviewed conversations → inbox list stays stale until reload
  or separate polling.

### B — BU-scoped

- No `view:open` / `view:close` needed for delivery (may still be useful for read-receipt
  tracking if that feature exists).
- Receives `message.new` for all BU conversations — must handle:
  - Update `conversations[]` in the store with the new last-message preview.
  - If `conversationId` matches `activeConversationId`: append to message thread.
  - Otherwise: increment unread count / show notification.
- More code, but enables richer real-time UI.

**Winner: neutral** — B adds frontend work but enables features; A is simpler but
requires polling for anything beyond the open conversation.

---

## 8. Horizontal Scaling

Both schemes support horizontal scaling.

### A — Conversation-scoped

Each hub instance subscribes only to the conversations actively viewed on that instance.
Instances are independent. A message published to `events:conversation:{id}` is received
only by instances that have a viewer. This is efficient: instances not hosting a viewer
are unaffected.

### B — BU-scoped

Each hub instance subscribes to the union of BU channels for all locally connected agents.
If agents from BU-1 are spread across 3 instances, all 3 instances subscribe to
`events:bu:bu-1`. Every published message is received and processed by all 3, even if
only 1 agent per instance is in BU-1.

In a large deployment with many agents per BU spread across many instances, BU-scoped
can result in more cross-instance message delivery. However, the absolute volume per BU
channel is still bounded by that BU's message rate, not by all BU channels combined.

**Winner: A** (marginally) — more surgical cross-instance delivery; B may deliver
redundant messages to instances with agents who are not viewing the affected conversation.
In practice this is rarely a bottleneck: Redis pub/sub is fast and BU channels are few.

---

## 9. Hot-Channel Risk

### A — Conversation-scoped

Load is naturally distributed: a very active conversation creates one busy channel, but
its traffic only reaches the instances with viewers of that conversation.

### B — BU-scoped

A very active BU (large team, high message rate) concentrates traffic on one channel.
All agents in that BU, on all instances, receive every message. This is the primary
scalability concern for Scheme B in high-volume deployments.

#### Why sharding is harder than it looks

The instinct when a channel gets too busy is to shard it:

```
events:bu:{bu_id}:shard:0
events:bu:{bu_id}:shard:1
...
events:bu:{bu_id}:shard:N-1
```

Conversations are assigned to shards deterministically, e.g.:

```
shard = hash(conversation_id) % N
```

A message for a conversation is published to its shard's channel. This spreads the
publish-side throughput across N Redis channels instead of 1. However, the correct
behavior depends entirely on what the Hub subscribes to, and here two fundamentally
different approaches diverge.

#### Approach S1 — Broadcast sharding (subscribe to all shards)

Every hub instance that has at least one agent in BU-X subscribes to **all N shards**
of `events:bu:{bu_id}`:

```
SUBSCRIBE events:bu:bu-x:shard:0
SUBSCRIBE events:bu:bu-x:shard:1
...
SUBSCRIBE events:bu:bu-x:shard:N-1
```

Subscription is still static: it happens at agent connect, just N times per BU instead
of once. The lifecycle complexity does not change.

**What this solves:** Redis internal per-channel throughput. If a single pub/sub channel
is saturated (which requires hundreds of thousands of messages per second on a single
BU — far beyond typical customer-service scale), spreading messages across N channels
reduces per-channel load.

**What this does NOT solve:** Each hub instance still receives and processes every
message for the BU. The number of messages a hub instance handles is unchanged; only
the Redis-level channel load is distributed. Agents still receive every `message.new`
for their BU. There is no reduction in application-level delivery volume.

In other words, S1 is a Redis infrastructure optimization, not an application-level
fan-out optimization. It is unlikely to be needed.

#### Approach S2 — Selective sharding (subscribe only to relevant shards)

To actually reduce what a hub instance receives, each instance would subscribe only to
the shards containing conversations that have active viewers on that instance:

```
agent opens conversation X (on shard 3) → Hub: SUBSCRIBE events:bu:bu-x:shard:3
                                              (if no other local viewer on shard 3)
agent closes conversation X             → Hub: UNSUBSCRIBE events:bu:bu-x:shard:3
                                              (if no other local viewer on shard 3)
```

This does reduce delivery: a hub instance only receives messages for the shards it is
watching. Agents not viewing any conversation in shard 3 are unaffected by its traffic.

**What this reintroduces:** This is structurally identical to Scheme A
(`events:conversation:{id}`) with one indirection layer added. The Hub again needs:

- A shard-assignment lookup: given a `conversation_id`, which shard does it belong to?
  (a DB query, a cache lookup, or a consistent-hash function)
- A `shardSubs map[string]int` ref-count per shard per BU.
- Dynamic `SUBSCRIBE` / `UNSUBSCRIBE` on every conversation open/close.
- All the same edge cases: abrupt disconnects, race conditions on concurrent open/close.
- The `view:open` / `view:close` signals must be re-introduced to drive shard
  subscriptions.

The only difference from Scheme A is that instead of one channel per conversation, there
are N channels per BU with multiple conversations per shard. The lifecycle complexity is
fully restored; the simplicity advantage of BU-scoped is eliminated.

#### The fundamental Redis pub/sub constraint

Both S1 and S2 run into the same underlying constraint: **Redis pub/sub is a broadcast
primitive**. Every subscriber to a channel receives every message on that channel. There
is no consumer-group model (like Kafka or SQS) where different subscribers receive
different subsets of messages from the same channel. The only way to reduce what a
subscriber receives is to subscribe to fewer channels — which means the publisher must
know, at publish time, which channel to use for each message, and subscribers must
choose which channels to join based on the messages they want.

This means any scheme that uses Redis pub/sub to reduce fan-out must encode the
filtering criterion into the channel name itself (conversation, shard, BU, etc.) and
manage subscriptions at that granularity. There is no free lunch: finer-grained
filtering always means more dynamic subscription management.

#### When does hot-channel risk actually matter?

A Redis pub/sub channel can sustain hundreds of thousands of publishes per second on
commodity hardware. For a customer-service deployment:

- A large BU might have 50 agents handling 500 concurrent conversations.
- Even at 1 message per second per conversation, that is 500 messages/second on the BU
  channel — well within Redis limits by 2–3 orders of magnitude.
- Each hub instance processes those 500 messages and routes them to the ~10–20 agents
  it hosts who belong to that BU. This is trivial CPU work.

Hot-channel risk is a theoretical concern that does not materialize at typical
customer-service scale. It would only become relevant in a BU with thousands of
conversations generating thousands of messages per second simultaneously, which is
outside the design envelope of this system.

**Winner: A** — better natural load distribution, though the practical gap is negligible
at realistic scale.

---

## Summary Table

| Dimension | A — Conversation-scoped | B — BU-scoped |
|---|---|---|
| Subscription lifecycle | Dynamic (view:open / view:close) | Static (connect / disconnect) |
| Active Redis channels | Up to N viewed conversations | Up to N BUs (small, fixed) |
| SUBSCRIBE/UNSUBSCRIBE churn | Every conversation open/close | Only on agent connect/disconnect |
| Delivery precision | Only to active viewer | All agents in BU |
| Access control alignment | Mismatched (BU rule ≠ conversation unit) | Exact match |
| Security isolation | Implicit; needs extra validation | Structurally enforced at subscribe |
| Backend complexity | Higher (convSubs, dynamic lifecycle) | Lower (buSubs, static per session) |
| Frontend complexity | Lower (only receives open convo) | Higher (must handle non-active convos) |
| Real-time inbox features | Not supported without extra work | Natively supported |
| Horizontal scaling efficiency | More surgical | Slightly more broadcast overhead |
| Hot-channel risk | Low (per conversation) | Possible for large, busy BUs |

---

## Recommendation

**Switch to `events:bu:{bu_id}`.**

The introduction of the BU access control rule ("an agent always sees all messages from
their BU") changes the fundamental requirement from "deliver only to the active viewer"
to "deliver to all authorized agents." Scheme A was designed for the former; it actively
fights the latter.

Scheme B:
- Eliminates the dynamic subscription lifecycle and all its edge cases.
- Aligns the Redis channel boundary with the access control boundary, making isolation
  correct by construction.
- Reduces active Redis channel count from one channel per concurrently viewed conversation to one channel per BU.
- Enables real-time inbox updates (unread badges, live previews) that Scheme A cannot
  provide without additional infrastructure.

The tradeoff is modest: the frontend must handle `message.new` for conversations not
currently open (enriching the inbox list), and busy BUs may produce slightly more
cross-instance message delivery overhead. Neither is a blocking concern at typical
customer-service scale.

### Suggested channel layout after migration

| Channel | Type | Subscribed by | Events |
|---|---|---|---|
| `events:global` | always-on | all hub instances | `conversation.new`, `conversation.updated` |
| `events:bu:{bu_id}` | per-session | hub instances with ≥1 agent in that BU | `message.new` |
