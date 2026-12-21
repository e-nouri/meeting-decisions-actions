import type { EnumOf } from "./enum.ts";

/** Why a user can open a meeting. "Shared" gives the results only: no transcript and no quotes. */
export const MeetingAccess = { Owner: "owner", Participant: "participant", Shared: "shared" } as const;
export type MeetingAccess = EnumOf<typeof MeetingAccess>;

export type MeetingSummary = {
  id: string;
  title: string;
  startedAt: Date;
  durationMinutes: number;
  owner: string;
  access: MeetingAccess;
};

export type MeetingDetails = MeetingSummary & {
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
