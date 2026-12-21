import { record } from "../audit/journal.ts";
import { forOrganization } from "../database/client.ts";
import { AuditAction, ExtractionStatus, type PrismaClient } from "../generated/prisma/client.ts";
import { canReadTranscript } from "../meetings/access.ts";
import type { SendExtractJob } from "../queue/client.ts";
import type { CurrentUser } from "../types/users.ts";

/**
 * Asks for the extraction of a meeting, if it has none or if the last one failed.
 * In each other state it changes nothing, so a second click does not use tokens again.
 * It gives false if the user cannot start it: only the owner and the participants can.
 * After a failure, the tokens stay: the parts that are already paid are not extracted again.
 */
export function startExtraction(
  database: PrismaClient,
  sendJob: SendExtractJob,
  user: CurrentUser,
  meetingId: string,
): Promise<boolean> {
  const { organizationId } = user;
  return forOrganization(database, organizationId, async (transaction) => {
    const meeting = await transaction.meeting.findFirst({ where: { id: meetingId, AND: canReadTranscript(user.id) } });
    if (!meeting) return false;
    const queued = { status: ExtractionStatus.queued, model: null, failure: null };
    const { count: added } = await transaction.extraction.createMany({
      data: [{ meetingId, organizationId, ...queued }],
      skipDuplicates: true,
    });
    const { count: restarted } = await transaction.extraction.updateMany({
      where: { meetingId, status: ExtractionStatus.failed },
      data: queued,
    });
    if (added + restarted > 0) {
      await record(transaction, user, AuditAction.extracted, { meetingId });
      await sendJob(transaction, { organizationId, meetingId });
    }
    return true;
  });
}
