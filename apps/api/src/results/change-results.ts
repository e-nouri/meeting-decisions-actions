import { record } from "../audit/journal.ts";
import { forOrganization } from "../database/client.ts";
import { AuditAction, type Prisma, type PrismaClient, ResultOrigin, ResultStatus } from "../generated/prisma/client.ts";
import { canReadTranscript } from "../meetings/access.ts";
import type { NewResult, ResultChange, ResultItem } from "../types/results.ts";
import type { CurrentUser } from "../types/users.ts";
import { toResultItem, withDetails } from "./visible.ts";

// The owner and the participants of a meeting can change its results.
// The functions return undefined if the user cannot, or if the new owner did not take part in the meeting.

type MeetingPeople = { ownerId: string; participants: { userId: string }[] };

const tookPart = (meeting: MeetingPeople, userId: string) =>
  meeting.ownerId === userId || meeting.participants.some((participant) => participant.userId === userId);

const toDate = (day: string | null) => (day === null ? null : new Date(day));

export function addResult(
  database: PrismaClient,
  user: CurrentUser,
  meetingId: string,
  { kind, text, ownerId, dueDate }: NewResult,
): Promise<ResultItem | undefined> {
  return forOrganization(database, user.organizationId, async (transaction) => {
    const meeting = await transaction.meeting.findFirst({
      where: { id: meetingId, AND: canReadTranscript(user.id) },
      include: { participants: true },
    });
    if (!meeting || (ownerId !== null && !tookPart(meeting, ownerId))) return undefined;
    const row = await transaction.result.create({
      data: {
        meetingId,
        organizationId: user.organizationId,
        kind,
        text,
        ownerId,
        dueDate: toDate(dueDate),
        origin: ResultOrigin.person,
        status: ResultStatus.approved,
      },
      include: withDetails,
    });
    await record(transaction, user, AuditAction.added, { meetingId, resultId: row.id });
    return toResultItem(row, user.id);
  });
}

export function changeResult(
  database: PrismaClient,
  user: CurrentUser,
  id: string,
  { text, ownerId, dueDate, done, status }: ResultChange,
): Promise<ResultItem | undefined> {
  return forOrganization(database, user.organizationId, async (transaction) => {
    const result = await transaction.result.findFirst({
      where: { id, status: { not: ResultStatus.rejected }, meeting: canReadTranscript(user.id) },
      include: { meeting: { include: { participants: true } } },
    });
    if (!result || (ownerId && !tookPart(result.meeting, ownerId))) return undefined;
    const data: Prisma.ResultUncheckedUpdateInput = {
      editedAt: new Date(),
      // A person who corrects a result also approves it.
      status: status ?? ResultStatus.approved,
    };
    if (text !== undefined) data.text = text;
    if (ownerId !== undefined) Object.assign(data, { ownerId, ownerName: null });
    if (dueDate !== undefined) data.dueDate = toDate(dueDate);
    if (done !== undefined) data.doneAt = done ? new Date() : null;
    const row = await transaction.result.update({ where: { id }, data, include: withDetails });
    const action = status === ResultStatus.rejected ? AuditAction.removed : AuditAction.corrected;
    await record(transaction, user, action, { meetingId: row.meetingId, resultId: id });
    return toResultItem(row, user.id);
  });
}
