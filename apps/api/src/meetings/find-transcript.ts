import { forOrganization } from "../database/client.ts";
import type { PrismaClient } from "../generated/prisma/client.ts";
import type { TranscriptTurn } from "../types/meetings.ts";
import type { CurrentUser } from "../types/users.ts";
import { canReadTranscript } from "./access.ts";

/** The transcript, or undefined if the user cannot read it. */
export async function findTranscript(
  database: PrismaClient,
  user: CurrentUser,
  meetingId: string,
): Promise<TranscriptTurn[] | undefined> {
  const meeting = await forOrganization(database, user.organizationId, (transaction) =>
    transaction.meeting.findFirst({
      where: { id: meetingId, AND: canReadTranscript(user.id) },
      select: {
        turns: {
          select: { position: true, speaker: true, startSeconds: true, endSeconds: true, text: true },
          orderBy: { position: "asc" },
        },
      },
    }),
  );
  return meeting?.turns;
}
