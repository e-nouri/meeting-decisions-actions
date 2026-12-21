import { z } from "zod";
import { type ExtractionStatus, ResultKind, type ResultOrigin, ResultStatus } from "../generated/prisma/client.ts";
import { PageQuery } from "./page.ts";

/** Below this confidence, a result waits for the approval of a person. */
export const MINIMUM_CONFIDENCE = 0.8;

export type ExtractionState = {
  status: ExtractionStatus;
  model: string | null;
  inputTokens: number;
  outputTokens: number;
  /** In US dollars. Null if LiteLLM does not know the price. */
  cost: number | null;
  failure: string | null;
  updatedAt: Date;
  /** The progress. The total is 0 until the worker starts. */
  parts: { done: number; total: number };
};

export type ResultItem = {
  id: string;
  kind: ResultKind;
  status: ResultStatus;
  origin: ResultOrigin;
  text: string;
  /** The id is null when the owner is not a user, or is not clear. */
  owner: { id: string | null; name: string } | null;
  /** For example "2026-10-08". */
  dueDate: string | null;
  done: boolean;
  confidence: number | null;
  /** A person approved it or changed it. */
  edited: boolean;
  /** False for a person who only received the meeting. */
  canEdit: boolean;
  /** Null for a person who only received the meeting. */
  quote: { text: string; position: number; startSeconds: number } | null;
  meeting: { id: string; title: string; startedAt: Date };
};

export const ResultsQuery = PageQuery.extend({ search: z.string().trim().max(100).default("") });
export type ResultsQuery = z.infer<typeof ResultsQuery>;

export const MeetingResultsQuery = PageQuery.extend({ kind: z.enum(ResultKind) });
export type MeetingResultsQuery = z.infer<typeof MeetingResultsQuery>;

const Text = z.string().trim().min(1).max(1000);
// The id of the owner or of a participant of the meeting, or null for nobody.
const OwnerId = z.string().nullable();
const DueDate = z.iso.date().nullable();

export const NewResult = z.strictObject({
  kind: z.enum(ResultKind),
  text: Text,
  ownerId: OwnerId.default(null),
  dueDate: DueDate.default(null),
});
export type NewResult = z.infer<typeof NewResult>;

/** Only what changes. To remove a result, a person rejects it: a new extraction then does not add it again. */
export const ResultChange = z
  .strictObject({
    text: Text,
    ownerId: OwnerId,
    dueDate: DueDate,
    done: z.boolean(),
    status: z.enum([ResultStatus.approved, ResultStatus.rejected]),
  })
  .partial();
export type ResultChange = z.infer<typeof ResultChange>;
