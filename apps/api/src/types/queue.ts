import { z } from "zod";
import type { EnumOf } from "./enum.ts";

export const Queue = { Extract: "extract" } as const;
export type Queue = EnumOf<typeof Queue>;

// Only identifiers. The queue tables have no row-level security, so transcript text must never be here.
export const ExtractJob = z.strictObject({
  organizationId: z.string(),
  meetingId: z.string(),
});
export type ExtractJob = z.infer<typeof ExtractJob>;
