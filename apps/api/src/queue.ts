import { PgBoss } from "pg-boss";
import { z } from "zod";

export const EXTRACT_QUEUE = "extract";

// Only identifiers. The queue tables have no row-level security, so transcript text must never be here.
export const ExtractJob = z.strictObject({
  organizationId: z.string(),
  meetingId: z.string(),
});
export type ExtractJob = z.infer<typeof ExtractJob>;

/** The queue as the application sees it. It cannot create or change the tables: see setup-queue.ts. */
export function openQueue(connectionString: string): PgBoss {
  const boss = new PgBoss({ connectionString, migrate: false, createSchema: false });
  boss.on("error", (error) => console.error("queue error:", error.message));
  return boss;
}
