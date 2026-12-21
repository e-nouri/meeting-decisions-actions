-- CreateEnum
CREATE TYPE "AuditAction" AS ENUM ('opened', 'extracted', 'added', 'corrected', 'removed', 'shared', 'share_stopped', 'refused');

-- CreateTable
CREATE TABLE "audit_events" (
    "id" TEXT NOT NULL DEFAULT gen_random_uuid(),
    "organization_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "action" "AuditAction" NOT NULL,
    "meeting_id" TEXT,
    "result_id" TEXT,
    "colleague_id" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "audit_events_organization_id_created_at_idx" ON "audit_events"("organization_id", "created_at");


-- The application adds events for its organization. It cannot read, change or delete them.
ALTER TABLE audit_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY same_organization ON audit_events FOR INSERT TO app
  WITH CHECK (organization_id = current_organization_id());
GRANT INSERT ON audit_events TO app;
