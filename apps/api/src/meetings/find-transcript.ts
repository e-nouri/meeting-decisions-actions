import { forOrganization } from "../database/client.ts";
import type { PrismaClient } from "../generated/prisma/client.ts";
import type { TranscriptTurn } from "../types/meetings.ts";
import { type Page, type PageQuery, toRange } from "../types/page.ts";
import type { CurrentUser } from "../types/users.ts";
import { canReadTranscript } from "./access.ts";

/** One page of the transcript, or undefined if the user cannot read it. */
export async function findTranscript(
  database: PrismaClient,
  user: CurrentUser,
  meetingId: string,
  query: PageQuery,
): Promise<Page<TranscriptTurn> | undefined> {
  const meeting = await forOrganization(database, user.organizationId, (transaction) =>
    transaction.meeting.findFirst({
      where: { id: meetingId, AND: canReadTranscript(user.id) },
      select: {
        _count: { select: { turns: true } },
        turns: {
          select: { position: true, speaker: true, startSeconds: true, endSeconds: true, text: true },
          orderBy: { position: "asc" },
          ...toRange(query),
        },
      },
    }),
  );
  return meeting ? { items: meeting.turns, total: meeting._count.turns } : undefined;
}
