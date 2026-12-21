import { record } from "../audit/journal.ts";
import { forOrganization } from "../database/client.ts";
import { AuditAction, type PrismaClient } from "../generated/prisma/client.ts";
import type { MeetingDetails } from "../types/meetings.ts";
import type { CurrentUser } from "../types/users.ts";
import { accessOf, canOpen } from "./access.ts";

/** One meeting, or undefined if the user cannot open it. */
export async function findMeeting(
  database: PrismaClient,
  user: CurrentUser,
  id: string,
): Promise<MeetingDetails | undefined> {
  const meeting = await forOrganization(database, user.organizationId, async (transaction) => {
    const found = await transaction.meeting.findFirst({
      where: { id, AND: canOpen(user.id) },
      include: { owner: true, participants: { include: { user: true } } },
    });
    if (found) await record(transaction, user, AuditAction.opened, { meetingId: id });
    return found;
  });
  if (!meeting) return undefined;
  return {
    id: meeting.id,
    title: meeting.title,
    startedAt: meeting.startedAt,
    durationMinutes: meeting.durationMinutes,
    owner: meeting.owner.name,
    ownerId: meeting.ownerId,
    access: accessOf(meeting, user.id),
    languages: meeting.languages,
    participants: meeting.participants.map(({ user: { id, name, title } }) => ({ id, name, title })),
    // commands/load-data.ts checks this shape before it saves it.
    externalParticipants: meeting.externalParticipants as MeetingDetails["externalParticipants"],
  };
}
