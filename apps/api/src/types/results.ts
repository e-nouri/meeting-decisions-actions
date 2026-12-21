import { z } from "zod";
import { type ExtractionStatus, ResultKind, type ResultOrigin, type ResultStatus } from "../generated/prisma/client.ts";
import { PageQuery } from "./page.ts";

/** Below this confidence, a result waits for the approval of a person. */
export const MINIMUM_CONFIDENCE = 0.8;

export type ExtractionState = {
  status: ExtractionStatus;
  model: string | null;
  inputTokens: number;
  outputTokens: number;
  failure: string | null;
  updatedAt: Date;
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
  edited: boolean;
  /** Null for a person who only received the meeting. */
  quote: { text: string; position: number; startSeconds: number } | null;
  meeting: { id: string; title: string; startedAt: Date };
};

export const ResultsQuery = PageQuery.extend({ search: z.string().trim().max(100).default("") });
export type ResultsQuery = z.infer<typeof ResultsQuery>;

export const MeetingResultsQuery = PageQuery.extend({ kind: z.enum(ResultKind) });
export type MeetingResultsQuery = z.infer<typeof MeetingResultsQuery>;
