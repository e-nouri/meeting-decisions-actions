import { forOrganization } from "../database/client.ts";
import type { PrismaClient } from "../generated/prisma/client.ts";
import type { MeetingSummary } from "../types/meetings.ts";
import type { CurrentUser } from "../types/users.ts";
import { accessOf, canOpen } from "./access.ts";

/** The meetings that the user can open, the newest first. */
export async function listMeetings(database: PrismaClient, user: CurrentUser): Promise<MeetingSummary[]> {
  const meetings = await forOrganization(database, user.organizationId, (transaction) =>
    transaction.meeting.findMany({
      where: canOpen(user.id),
      include: { owner: true, participants: true },
      orderBy: { startedAt: "desc" },
    }),
  );
  return meetings.map((meeting) => ({
    id: meeting.id,
    title: meeting.title,
    startedAt: meeting.startedAt,
    durationMinutes: meeting.durationMinutes,
    owner: meeting.owner.name,
    access: accessOf(meeting, user.id),
  }));
}
