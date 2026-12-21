import { type AuditTarget, record } from "../audit/journal.ts";
import { forOrganization } from "../database/client.ts";
import { AuditAction, type PrismaClient } from "../generated/prisma/client.ts";
import type { CurrentUser } from "../types/users.ts";
import { type HttpError, notFound } from "./errors.ts";

/** Records the refused access, and gives the error to throw. */
export async function refuse(database: PrismaClient, user: CurrentUser, target: AuditTarget): Promise<HttpError> {
  await forOrganization(database, user.organizationId, (transaction) =>
    record(transaction, user, AuditAction.refused, target),
  );
  return notFound();
}
