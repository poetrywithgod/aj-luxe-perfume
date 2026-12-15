-- AlterTable
ALTER TABLE "conversations" ADD COLUMN "adminLastReadAt" TIMESTAMP(3);

-- Existing conversations count as already read, so the Inbox doesn't open
-- with every old thread flagged unread.
UPDATE "conversations" SET "adminLastReadAt" = CURRENT_TIMESTAMP;
