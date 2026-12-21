-- CreateEnum
CREATE TYPE "ExtractionStatus" AS ENUM ('queued', 'running', 'done', 'failed');

-- CreateEnum
CREATE TYPE "ResultKind" AS ENUM ('decision', 'action');

-- CreateEnum
CREATE TYPE "ResultStatus" AS ENUM ('waiting', 'approved', 'rejected');

-- CreateEnum
CREATE TYPE "ResultOrigin" AS ENUM ('extraction', 'person');

-- CreateTable
CREATE TABLE "extractions" (
    "meeting_id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "status" "ExtractionStatus" NOT NULL,
    "model" TEXT,
    "input_tokens" INTEGER NOT NULL DEFAULT 0,
    "output_tokens" INTEGER NOT NULL DEFAULT 0,
    "failure" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "extractions_pkey" PRIMARY KEY ("meeting_id")
);

-- CreateTable
CREATE TABLE "results" (
    "id" TEXT NOT NULL DEFAULT gen_random_uuid(),
    "meeting_id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "kind" "ResultKind" NOT NULL,
    "status" "ResultStatus" NOT NULL,
    "origin" "ResultOrigin" NOT NULL,
    "text" TEXT NOT NULL,
    "owner_id" TEXT,
    "owner_name" TEXT,
    "due_date" DATE,
    "done_at" TIMESTAMPTZ,
    "quote" TEXT,
    "turn_position" INTEGER,
    "confidence" DOUBLE PRECISION,
    "edited_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "results_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "extractions_meeting_id_organization_id_key" ON "extractions"("meeting_id", "organization_id");

-- CreateIndex
CREATE INDEX "results_meeting_id_idx" ON "results"("meeting_id");

-- CreateIndex
CREATE INDEX "results_owner_id_idx" ON "results"("owner_id");

-- AddForeignKey
ALTER TABLE "extractions" ADD CONSTRAINT "extractions_meeting_id_organization_id_fkey" FOREIGN KEY ("meeting_id", "organization_id") REFERENCES "meetings"("id", "organization_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "results" ADD CONSTRAINT "results_meeting_id_organization_id_fkey" FOREIGN KEY ("meeting_id", "organization_id") REFERENCES "meetings"("id", "organization_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "results" ADD CONSTRAINT "results_owner_id_organization_id_fkey" FOREIGN KEY ("owner_id", "organization_id") REFERENCES "users"("id", "organization_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "results" ADD CONSTRAINT "results_meeting_id_turn_position_fkey" FOREIGN KEY ("meeting_id", "turn_position") REFERENCES "turns"("meeting_id", "position") ON DELETE RESTRICT ON UPDATE CASCADE;


-- The same protection as the other tables.
ALTER TABLE extractions ENABLE ROW LEVEL SECURITY;
CREATE POLICY same_organization ON extractions TO app
  USING (organization_id = current_organization_id())
  WITH CHECK (organization_id = current_organization_id());

ALTER TABLE results ENABLE ROW LEVEL SECURITY;
CREATE POLICY same_organization ON results TO app
  USING (organization_id = current_organization_id())
  WITH CHECK (organization_id = current_organization_id());

GRANT SELECT, INSERT, UPDATE ON extractions TO app;
GRANT SELECT, INSERT, UPDATE, DELETE ON results TO app;
