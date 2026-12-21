-- How many parts the transcript has. 0 until the worker knows it.
ALTER TABLE "extractions" ADD COLUMN "part_count" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "extraction_parts" (
    "meeting_id" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "organization_id" TEXT NOT NULL,
    "found" JSONB NOT NULL,

    CONSTRAINT "extraction_parts_pkey" PRIMARY KEY ("meeting_id","position")
);

-- AddForeignKey
ALTER TABLE "extraction_parts" ADD CONSTRAINT "extraction_parts_meeting_id_organization_id_fkey" FOREIGN KEY ("meeting_id", "organization_id") REFERENCES "extractions"("meeting_id", "organization_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- The same protection as the other tables.
ALTER TABLE extraction_parts ENABLE ROW LEVEL SECURITY;
CREATE POLICY same_organization ON extraction_parts TO app
  USING (organization_id = current_organization_id())
  WITH CHECK (organization_id = current_organization_id());

GRANT SELECT, INSERT, DELETE ON extraction_parts TO app;
