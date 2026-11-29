-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "PostKind" AS ENUM ('TEXT', 'IMAGE', 'LINK');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "username" VARCHAR(40) NOT NULL,
    "display_name" VARCHAR(80) NOT NULL,
    "password_hash" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "token_hash" VARCHAR(64) NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "posts" (
    "id" UUID NOT NULL,
    "author_id" UUID NOT NULL,
    "kind" "PostKind" NOT NULL,
    "text" VARCHAR(500),
    "url" VARCHAR(2048),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "posts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "friendships" (
    "user_low_id" UUID NOT NULL,
    "user_high_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "friendships_pkey" PRIMARY KEY ("user_low_id","user_high_id")
);

-- CreateTable
CREATE TABLE "conversations" (
    "id" UUID NOT NULL,
    "participant_low_id" UUID NOT NULL,
    "participant_high_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "conversations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "messages" (
    "id" UUID NOT NULL,
    "conversation_id" UUID NOT NULL,
    "sender_id" UUID NOT NULL,
    "content" VARCHAR(2000) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "messages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_username_key" ON "users"("username");

-- CreateIndex
CREATE UNIQUE INDEX "sessions_token_hash_key" ON "sessions"("token_hash");

-- CreateIndex
CREATE INDEX "sessions_user_id_idx" ON "sessions"("user_id");

-- CreateIndex
CREATE INDEX "sessions_expires_at_idx" ON "sessions"("expires_at");

-- CreateIndex
CREATE INDEX "posts_author_id_created_at_id_idx" ON "posts"("author_id", "created_at" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "friendships_user_high_id_idx" ON "friendships"("user_high_id");

-- CreateIndex
CREATE INDEX "conversations_participant_high_id_idx" ON "conversations"("participant_high_id");

-- CreateIndex
CREATE UNIQUE INDEX "conversations_participant_low_id_participant_high_id_key" ON "conversations"("participant_low_id", "participant_high_id");

-- CreateIndex
CREATE INDEX "messages_conversation_id_created_at_id_idx" ON "messages"("conversation_id", "created_at", "id");

-- CreateIndex
CREATE INDEX "messages_sender_id_idx" ON "messages"("sender_id");

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "posts" ADD CONSTRAINT "posts_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "friendships" ADD CONSTRAINT "friendships_user_low_id_fkey" FOREIGN KEY ("user_low_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "friendships" ADD CONSTRAINT "friendships_user_high_id_fkey" FOREIGN KEY ("user_high_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_participant_low_id_fkey" FOREIGN KEY ("participant_low_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_participant_high_id_fkey" FOREIGN KEY ("participant_high_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "messages" ADD CONSTRAINT "messages_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "messages" ADD CONSTRAINT "messages_sender_id_fkey" FOREIGN KEY ("sender_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- PostgreSQL backstops supplement domain validation; Prisma schema syntax does
-- not represent these CHECK constraints or the participant-integrity trigger.
ALTER TABLE users ADD CONSTRAINT users_normalized_identifiers CHECK (
    email = lower(btrim(email)) AND length(email) > 3 AND position('@' in email) > 1
    AND username = lower(btrim(username)) AND username ~ '^[a-z0-9_]{3,40}$'
    AND length(btrim(display_name)) > 0
);
ALTER TABLE users ADD CONSTRAINT users_password_hash CHECK (password_hash LIKE '$argon2id$%');
ALTER TABLE sessions ADD CONSTRAINT sessions_token_hash CHECK (token_hash ~ '^[0-9a-f]{64}$');
ALTER TABLE posts ADD CONSTRAINT posts_content CHECK (
    (kind = 'TEXT' AND text IS NOT NULL AND length(btrim(text)) > 0 AND url IS NULL)
    OR (kind IN ('IMAGE', 'LINK') AND url IS NOT NULL AND url ~* '^https?://[^[:space:]]+$')
);
ALTER TABLE friendships ADD CONSTRAINT friendships_canonical_pair CHECK (user_low_id < user_high_id);
ALTER TABLE conversations ADD CONSTRAINT conversations_canonical_pair CHECK (participant_low_id < participant_high_id);
ALTER TABLE messages ADD CONSTRAINT messages_content CHECK (length(btrim(content)) > 0);

CREATE FUNCTION enforce_message_participant() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM conversations
        WHERE id = NEW.conversation_id
          AND NEW.sender_id IN (participant_low_id, participant_high_id)
    ) THEN
        RAISE EXCEPTION 'Message sender must belong to conversation' USING ERRCODE = '23514';
    END IF;
    RETURN NEW;
END;
$$;
CREATE TRIGGER messages_participant
BEFORE INSERT OR UPDATE OF conversation_id, sender_id ON messages
FOR EACH ROW EXECUTE FUNCTION enforce_message_participant();

-- Conversation identity is immutable: changing the pair underneath existing
-- messages would bypass the insert/update participant-integrity check above.
CREATE FUNCTION preserve_conversation_pair() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.participant_low_id IS DISTINCT FROM OLD.participant_low_id
       OR NEW.participant_high_id IS DISTINCT FROM OLD.participant_high_id THEN
        RAISE EXCEPTION 'Conversation participant pair is immutable' USING ERRCODE = '23514';
    END IF;
    RETURN NEW;
END;
$$;
CREATE TRIGGER conversations_immutable_pair
BEFORE UPDATE OF participant_low_id, participant_high_id ON conversations
FOR EACH ROW EXECUTE FUNCTION preserve_conversation_pair();
