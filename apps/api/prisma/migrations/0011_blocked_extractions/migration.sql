-- A user cannot start a blocked extraction again. Only scripts/unblock.sh can release it.
ALTER TYPE "ExtractionStatus" ADD VALUE 'blocked';

-- How many runs failed. One run is all the tries of one job.
ALTER TABLE "extractions" ADD COLUMN "failed_runs" INTEGER NOT NULL DEFAULT 0;
