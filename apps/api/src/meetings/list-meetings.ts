import { forOrganization } from "../database/client.ts";
import type { Prisma, PrismaClient } from "../generated/prisma/client.ts";
import type { MeetingSummary, MeetingsQuery } from "../types/meetings.ts";
import { type Page, toRange } from "../types/page.ts";
import type { CurrentUser } from "../types/users.ts";
import { accessOf, canOpen } from "./access.ts";

/** One page of the meetings that the user can open. The search reads the title and the name of the owner. */
export async function listMeetings(
  database: PrismaClient,
  user: CurrentUser,
  query: MeetingsQuery,
): Promise<Page<MeetingSummary>> {
  const contains = { contains: query.search, mode: "insensitive" } as const;
  const where: Prisma.MeetingWhereInput = {
    AND: [canOpen(user.id), query.search ? { OR: [{ title: contains }, { owner: { name: contains } }] } : {}],
  };
  const { meetings, total } = await forOrganization(database, user.organizationId, async (transaction) => ({
    meetings: await transaction.meeting.findMany({
      where,
      include: { owner: true, participants: true },
      // The id gives a fixed order to equal values, so a meeting is never on two pages.
      orderBy: [{ [query.sort]: query.direction }, { id: "asc" }],
      ...toRange(query),
    }),
    total: await transaction.meeting.count({ where }),
  }));
  return {
    items: meetings.map((meeting) => ({
      id: meeting.id,
      title: meeting.title,
      startedAt: meeting.startedAt,
      durationMinutes: meeting.durationMinutes,
      owner: meeting.owner.name,
      access: accessOf(meeting, user.id),
    })),
    total,
  };
}
