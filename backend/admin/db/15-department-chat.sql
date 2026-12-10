-- Shared local department-chat history for the self-contained demo.
-- The personal knowledge assistant remains a separate surface and permission
-- boundary. System messages use an immutable notification event_key so a
-- workflow retry cannot duplicate a chat post.

CREATE SCHEMA IF NOT EXISTS governance;

CREATE TABLE IF NOT EXISTS governance.department_chat_messages (
    message_id BIGSERIAL PRIMARY KEY,
    channel_key TEXT NOT NULL CHECK (channel_key IN ('sales', 'management')),
    sender_kind TEXT NOT NULL CHECK (sender_kind IN ('user', 'system')),
    sender_fixture TEXT REFERENCES governance.fixture_users(fixture_key),
    sender_role_key TEXT NOT NULL REFERENCES governance.roles(role_key),
    sender_display_name TEXT NOT NULL,
    title TEXT NOT NULL,
    body TEXT NOT NULL CHECK (char_length(body) BETWEEN 1 AND 4000),
    source_kind TEXT NOT NULL CHECK (source_kind IN ('user', 'notification', 'system')),
    source_id TEXT,
    event_key TEXT,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (event_key, channel_key)
);

CREATE INDEX IF NOT EXISTS department_chat_channel_created_idx
    ON governance.department_chat_messages (channel_key, created_at, message_id);

-- The first local draft used a global event key. Upgrade existing volumes to
-- deduplicate once per channel so a cross-department event is visible in both.
ALTER TABLE governance.department_chat_messages
    DROP CONSTRAINT IF EXISTS department_chat_messages_event_key_key;
DROP INDEX IF EXISTS governance.department_chat_event_channel_idx;
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
         WHERE conname = 'department_chat_event_channel_key'
           AND conrelid = 'governance.department_chat_messages'::regclass
    ) THEN
        ALTER TABLE governance.department_chat_messages
            ADD CONSTRAINT department_chat_event_channel_key UNIQUE (event_key, channel_key);
    END IF;
END $$;

COMMENT ON TABLE governance.department_chat_messages IS
    'Shared local history for role-filtered Sales and Management demo channels.';
