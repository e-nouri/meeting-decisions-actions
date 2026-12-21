import type { AuditAction, Prisma } from "../generated/prisma/client.ts";
import type { CurrentUser } from "../types/users.ts";

export type AuditTarget = { meetingId?: string; resultId?: string; colleagueId?: string };

/**
 * Writes one event in the journal: ids only, never the text of a meeting.
 * It uses the transaction of the change, so a change without its event is not possible.
 */
export async function record(
  transaction: Prisma.TransactionClient,
  user: CurrentUser,
  action: AuditAction,
  target: AuditTarget,
): Promise<void> {
  // "create" reads the row that it adds, and the application has no right to read the journal.
  await transaction.auditEvent.createMany({
    data: [{ organizationId: user.organizationId, userId: user.id, action, ...target }],
  });
}
