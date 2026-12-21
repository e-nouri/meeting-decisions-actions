import type { EnumOf } from "./enum.ts";

export const ApiRoute = {
  Health: "/health",
  Users: "/users",
  Meetings: "/meetings",
  Meeting: "/meetings/:meetingId",
  Transcript: "/meetings/:meetingId/transcript",
  Extraction: "/meetings/:meetingId/extraction",
  MeetingResults: "/meetings/:meetingId/results",
  Shares: "/meetings/:meetingId/shares",
  Share: "/meetings/:meetingId/shares/:userId",
  Result: "/results/:resultId",
  Actions: "/actions",
  Decisions: "/decisions",
} as const;
export type ApiRoute = EnumOf<typeof ApiRoute>;

/** The fake login: the browser sends the id of the chosen user, and nothing else. */
export const USER_HEADER = "x-user-id";
