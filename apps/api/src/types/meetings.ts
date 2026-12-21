import { z } from "zod";
import type { EnumOf } from "./enum.ts";
import { PageQuery, SortDirection } from "./page.ts";

/** Why a user can open a meeting. "Shared" gives the results only: no transcript and no quotes. */
export const MeetingAccess = { Owner: "owner", Participant: "participant", Shared: "shared" } as const;
export type MeetingAccess = EnumOf<typeof MeetingAccess>;

export const MeetingSort = { Title: "title", StartedAt: "startedAt", Duration: "durationMinutes" } as const;
export type MeetingSort = EnumOf<typeof MeetingSort>;

export const MeetingsQuery = PageQuery.extend({
  search: z.string().trim().max(100).default(""),
  sort: z.enum(MeetingSort).default(MeetingSort.StartedAt),
  direction: z.enum(SortDirection).default(SortDirection.Descending),
});
export type MeetingsQuery = z.infer<typeof MeetingsQuery>;

export type MeetingSummary = {
  id: string;
  title: string;
  startedAt: Date;
  durationMinutes: number;
  owner: string;
  access: MeetingAccess;
};

export type MeetingDetails = MeetingSummary & {
  ownerId: string;
  languages: string[];
  participants: { id: string; name: string; title: string }[];
  externalParticipants: { name: string; company: string; title: string }[];
};

export type TranscriptTurn = {
  position: number;
  speaker: string;
  startSeconds: number;
  endSeconds: number;
  text: string;
};

/** A person who can receive the results of a meeting. */
export type Colleague = { id: string; name: string; title: string; shared: boolean };
