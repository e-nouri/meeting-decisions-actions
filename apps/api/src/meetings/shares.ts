import { record } from "../audit/journal.ts";
import { forOrganization } from "../database/client.ts";
import { AuditAction, type Prisma, type PrismaClient } from "../generated/prisma/client.ts";
import type { Colleague } from "../types/meetings.ts";
import type { CurrentUser } from "../types/users.ts";

// Only the owner of a meeting shares it. The functions return undefined or false for each other user.
// Row-level security hides the users of the other organizations, so nobody can share with them.

const canReceive = (meetingId: string, ownerId: string): Prisma.UserWhereInput => ({
  id: { not: ownerId },
  participations: { none: { meetingId } },
});

/** The colleagues who did not take part in the meeting, and if they received it. */
export function listColleagues(
  database: PrismaClient,
  user: CurrentUser,
  meetingId: string,
): Promise<Colleague[] | undefined> {
  return forOrganization(database, user.organizationId, async (transaction) => {
    if (!(await transaction.meeting.findFirst({ where: { id: meetingId, ownerId: user.id } }))) return undefined;
    const colleagues = await transaction.user.findMany({
      where: canReceive(meetingId, user.id),
      include: { shares: { where: { meetingId } } },
      orderBy: [{ name: "asc" }, { id: "asc" }],
    });
    return colleagues.map(({ id, name, title, shares }) => ({ id, name, title, shared: shares.length > 0 }));
  });
}

/** Starts or stops a share. It gives false if the user is not the owner, or if the colleague cannot receive it. */
export function setShare(
  database: PrismaClient,
  user: CurrentUser,
  meetingId: string,
  colleagueId: string,
  shared: boolean,
): Promise<boolean> {
  return forOrganization(database, user.organizationId, async (transaction) => {
    if (!(await transaction.meeting.findFirst({ where: { id: meetingId, ownerId: user.id } }))) return false;
    const colleague = await transaction.user.findFirst({ where: { AND: canReceive(meetingId, user.id), id: colleagueId } });
    if (!colleague) return false;
    const share = { meetingId, userId: colleagueId, organizationId: user.organizationId };
    if (shared) await transaction.meetingShare.createMany({ data: [share], skipDuplicates: true });
    else await transaction.meetingShare.deleteMany({ where: share });
    const action = shared ? AuditAction.shared : AuditAction.share_stopped;
    await record(transaction, user, action, { meetingId, colleagueId });
    return true;
  });
}
