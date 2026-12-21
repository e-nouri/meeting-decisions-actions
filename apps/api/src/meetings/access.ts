import type { Prisma } from "../generated/prisma/client.ts";
import { MeetingAccess } from "../types/meetings.ts";

// The access rule. Each query about a meeting must use it. There is no exception for the admins.
// Row-level security already removes the meetings of the other organizations.

/** The owner and the participants: they see everything. */
export function canReadTranscript(userId: string): Prisma.MeetingWhereInput {
  return { OR: [{ ownerId: userId }, { participants: { some: { userId } } }] };
}

/** The same persons, and those who received the meeting. */
export function canOpen(userId: string): Prisma.MeetingWhereInput {
  return { OR: [canReadTranscript(userId), { shares: { some: { userId } } }] };
}

/** For a meeting that the user can open. */
export function accessOf(meeting: { ownerId: string; participants: { userId: string }[] }, userId: string): MeetingAccess {
  if (meeting.ownerId === userId) return MeetingAccess.Owner;
  if (meeting.participants.some((participant) => participant.userId === userId)) return MeetingAccess.Participant;
  return MeetingAccess.Shared;
}
