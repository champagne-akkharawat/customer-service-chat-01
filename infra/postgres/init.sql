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

-- Seed data for development (idempotent)

-- Agents
INSERT INTO agents (agent_id, email, password_hash, full_name, short_name) VALUES
  ('a1000000-0000-0000-0000-000000000001', 'alice@aura.test', '$2a$10$AQCAkNpC35vDwD2IFQT19eV.l0yXcnTtvqDQUFcinqnzKHGi.yGVy', 'Alice Chen', 'Alice'),
  ('a1000000-0000-0000-0000-000000000002', 'bob@aura.test',   '$2a$10$AQCAkNpC35vDwD2IFQT19eV.l0yXcnTtvqDQUFcinqnzKHGi.yGVy', 'Bob Tanaka', 'Bob')
ON CONFLICT DO NOTHING;

-- Channels
INSERT INTO channels (channel_id, name, type) VALUES
  (1, 'Aura LINE Official', 'LINE'),
  (2, 'Aura Instagram',     'IG'),
  (3, 'Aura Facebook',      'FB')
ON CONFLICT DO NOTHING;

-- Customers
INSERT INTO customers (customer_id, full_name, short_name, phone, email, location) VALUES
  ('c1000000-0000-0000-0000-000000000001', 'Somchai Jaidee',   'Somchai', '+66812345678', 'somchai@email.com',  'Bangkok, Thailand'),
  ('c1000000-0000-0000-0000-000000000002', 'Nopporn Wattana',  'Nopporn', '+66823456789', 'nopporn@email.com',  'Chiang Mai, Thailand'),
  ('c1000000-0000-0000-0000-000000000003', 'Malee Srisuk',     'Malee',   '+66834567890', 'malee@email.com',    'Phuket, Thailand')
ON CONFLICT DO NOTHING;

-- Conversations (mix of states)
-- 1: waiting, no owner (Somchai on LINE)
-- 2: ongoing, owned by Alice (Nopporn on IG)
-- 3: ongoing, owned by Bob (Malee on FB)
-- 4: waiting, no owner (Somchai on IG)
-- 5: ongoing, owned by Alice (Malee on LINE)
INSERT INTO conversations (conversation_id, status, channel_id, customer_id, owner_agent_id, created_at, updated_at) VALUES
  ('d1000000-0000-0000-0000-000000000001', 'waiting',  1, 'c1000000-0000-0000-0000-000000000001', NULL,                                    NOW() - INTERVAL '10 minutes', NOW() - INTERVAL '2 minutes'),
  ('d1000000-0000-0000-0000-000000000002', 'ongoing',  2, 'c1000000-0000-0000-0000-000000000002', 'a1000000-0000-0000-0000-000000000001', NOW() - INTERVAL '30 minutes', NOW() - INTERVAL '5 minutes'),
  ('d1000000-0000-0000-0000-000000000003', 'ongoing',  3, 'c1000000-0000-0000-0000-000000000003', 'a1000000-0000-0000-0000-000000000002', NOW() - INTERVAL '45 minutes', NOW() - INTERVAL '8 minutes'),
  ('d1000000-0000-0000-0000-000000000004', 'waiting',  2, 'c1000000-0000-0000-0000-000000000001', NULL,                                    NOW() - INTERVAL '5 minutes',  NOW() - INTERVAL '1 minute'),
  ('d1000000-0000-0000-0000-000000000005', 'ongoing',  1, 'c1000000-0000-0000-0000-000000000003', 'a1000000-0000-0000-0000-000000000001', NOW() - INTERVAL '20 minutes', NOW() - INTERVAL '3 minutes')
ON CONFLICT DO NOTHING;

-- Messages for conversation 1 (waiting — customer initiated)
INSERT INTO conversation_histories (conversation_id, sender_type, sender_agent_id, sender_name, sender_short_name, content, created_at) VALUES
  ('d1000000-0000-0000-0000-000000000001', 'customer', NULL, 'Somchai Jaidee', 'Somchai', 'สวัสดีครับ ต้องการสอบถามเรื่องโปรแกรม wellness', NOW() - INTERVAL '10 minutes'),
  ('d1000000-0000-0000-0000-000000000001', 'customer', NULL, 'Somchai Jaidee', 'Somchai', 'มีแพ็คเกจสำหรับ 2 คนไหมครับ?', NOW() - INTERVAL '2 minutes')
ON CONFLICT DO NOTHING;

-- Messages for conversation 2 (Alice ongoing with Nopporn)
INSERT INTO conversation_histories (conversation_id, sender_type, sender_agent_id, sender_name, sender_short_name, content, created_at) VALUES
  ('d1000000-0000-0000-0000-000000000002', 'customer', NULL,                                    'Nopporn Wattana', 'Nopporn', 'Hello, I would like to book a massage session', NOW() - INTERVAL '30 minutes'),
  ('d1000000-0000-0000-0000-000000000002', 'agent',    'a1000000-0000-0000-0000-000000000001', 'Alice Chen',      'Alice',   'Hi Nopporn! Of course, which date works for you?', NOW() - INTERVAL '25 minutes'),
  ('d1000000-0000-0000-0000-000000000002', 'customer', NULL,                                    'Nopporn Wattana', 'Nopporn', 'This Saturday afternoon if possible', NOW() - INTERVAL '20 minutes'),
  ('d1000000-0000-0000-0000-000000000002', 'agent',    'a1000000-0000-0000-0000-000000000001', 'Alice Chen',      'Alice',   'Let me check availability for you', NOW() - INTERVAL '5 minutes')
ON CONFLICT DO NOTHING;

-- Messages for conversation 3 (Bob ongoing with Malee)
INSERT INTO conversation_histories (conversation_id, sender_type, sender_agent_id, sender_name, sender_short_name, content, created_at) VALUES
  ('d1000000-0000-0000-0000-000000000003', 'customer', NULL,                                    'Malee Srisuk', 'Malee', 'สอบถามเรื่องราคาครีมบำรุงผิวค่ะ', NOW() - INTERVAL '45 minutes'),
  ('d1000000-0000-0000-0000-000000000003', 'agent',    'a1000000-0000-0000-0000-000000000002', 'Bob Tanaka',   'Bob',   'สวัสดีครับคุณ Malee ยินดีให้ข้อมูลครับ', NOW() - INTERVAL '40 minutes'),
  ('d1000000-0000-0000-0000-000000000003', 'customer', NULL,                                    'Malee Srisuk', 'Malee', 'ขอบคุณค่ะ มีส่วนลดสำหรับสมาชิกไหมคะ?', NOW() - INTERVAL '8 minutes')
ON CONFLICT DO NOTHING;

-- Message for conversation 4 (waiting)
INSERT INTO conversation_histories (conversation_id, sender_type, sender_agent_id, sender_name, sender_short_name, content, created_at) VALUES
  ('d1000000-0000-0000-0000-000000000004', 'customer', NULL, 'Somchai Jaidee', 'Somchai', 'ติดต่อเรื่องนัดหมายครับ', NOW() - INTERVAL '1 minute')
ON CONFLICT DO NOTHING;

-- Messages for conversation 5 (Alice + Malee on LINE)
INSERT INTO conversation_histories (conversation_id, sender_type, sender_agent_id, sender_name, sender_short_name, content, created_at) VALUES
  ('d1000000-0000-0000-0000-000000000005', 'customer', NULL,                                    'Malee Srisuk', 'Malee', 'ต้องการจองโปรแกรม detox ค่ะ', NOW() - INTERVAL '20 minutes'),
  ('d1000000-0000-0000-0000-000000000005', 'agent',    'a1000000-0000-0000-0000-000000000001', 'Alice Chen',   'Alice', 'สวัสดีครับ ยินดีช่วยเหลือ มีโปรแกรม 3 วัน 5 วัน และ 7 วันครับ', NOW() - INTERVAL '3 minutes')
ON CONFLICT DO NOTHING;

-- Tell the Go migration runner that these migrations were already applied via init.sql
CREATE TABLE IF NOT EXISTS schema_migrations (
    version    TEXT PRIMARY KEY,
    applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
INSERT INTO schema_migrations (version) VALUES
  ('001_initial_schema.sql'),
  ('002_seed_data.sql')
ON CONFLICT DO NOTHING;
