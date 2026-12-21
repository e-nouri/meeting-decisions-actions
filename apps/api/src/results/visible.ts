import { type Prisma, ResultStatus } from "../generated/prisma/client.ts";
import { accessOf, canOpen, canReadTranscript } from "../meetings/access.ts";
import { MeetingAccess } from "../types/meetings.ts";
import type { ResultItem } from "../types/results.ts";

// A result follows the access of its meeting. Each query about a result must use one of these two rules.

/** What a user can see. A person who only received the meeting does not see what waits for approval. */
export function visibleTo(userId: string): Prisma.ResultWhereInput {
  return {
    OR: [
      { status: ResultStatus.approved, meeting: canOpen(userId) },
      { status: ResultStatus.waiting, meeting: canReadTranscript(userId) },
    ],
  };
}

/** Only what is approved: for the lists across the meetings. */
export function approvedFor(userId: string): Prisma.ResultWhereInput {
  return { status: ResultStatus.approved, meeting: canOpen(userId) };
}

export const withDetails = {
  owner: true,
  turn: { select: { startSeconds: true } },
  meeting: { include: { participants: true } },
} satisfies Prisma.ResultInclude;

type ResultRow = Prisma.ResultGetPayload<{ include: typeof withDetails }>;

/** The result as the user can see it: without the quote if they cannot read the transcript. */
export function toResultItem(row: ResultRow, userId: string): ResultItem {
  const canEdit = accessOf(row.meeting, userId) !== MeetingAccess.Shared;
  const ownerName = row.owner?.name ?? row.ownerName;
  return {
    id: row.id,
    kind: row.kind,
    status: row.status,
    origin: row.origin,
    text: row.text,
    owner: ownerName ? { id: row.ownerId, name: ownerName } : null,
    dueDate: row.dueDate?.toISOString().slice(0, 10) ?? null,
    done: row.doneAt !== null,
    confidence: row.confidence,
    edited: row.editedAt !== null,
    canEdit,
    quote:
      canEdit && row.quote !== null && row.turnPosition !== null && row.turn
        ? { text: row.quote, position: row.turnPosition, startSeconds: row.turn.startSeconds }
        : null,
    meeting: { id: row.meeting.id, title: row.meeting.title, startedAt: row.meeting.startedAt },
  };
}
