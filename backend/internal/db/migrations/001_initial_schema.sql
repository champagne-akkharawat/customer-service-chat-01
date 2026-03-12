CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE agents (
    agent_id    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email       TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    full_name   TEXT NOT NULL,
    short_name  TEXT NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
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
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE conversations (
    conversation_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    status          TEXT NOT NULL CHECK (status IN ('waiting', 'ongoing')),
    channel_id      INT NOT NULL REFERENCES channels(channel_id),
    customer_id     UUID NOT NULL REFERENCES customers(customer_id),
    owner_agent_id  UUID REFERENCES agents(agent_id),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE conversation_histories (
    message_id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id   UUID NOT NULL REFERENCES conversations(conversation_id),
    sender_type       TEXT NOT NULL CHECK (sender_type IN ('agent', 'customer')),
    sender_agent_id   UUID REFERENCES agents(agent_id),
    sender_name       TEXT NOT NULL,
    sender_short_name TEXT NOT NULL,
    content           TEXT NOT NULL,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_conversations_status ON conversations(status);
CREATE INDEX idx_conversations_owner ON conversations(owner_agent_id);
CREATE INDEX idx_conversations_channel ON conversations(channel_id);
CREATE INDEX idx_conversations_updated ON conversations(updated_at DESC);
CREATE INDEX idx_histories_conversation ON conversation_histories(conversation_id, created_at);
