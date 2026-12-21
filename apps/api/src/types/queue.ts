import { z } from "zod";
import type { EnumOf } from "./enum.ts";

/** "ExtractDead" gets a job when all its tries failed, also when the worker died and could not say it. */
export const Queue = { Extract: "extract", ExtractDead: "extract-dead" } as const;
export type Queue = EnumOf<typeof Queue>;

// Only identifiers. The queue tables have no row-level security, so transcript text must never be here.
export const ExtractJob = z.strictObject({
  organizationId: z.string(),
  meetingId: z.string(),
});
export type ExtractJob = z.infer<typeof ExtractJob>;
