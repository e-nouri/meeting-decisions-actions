import type { PrismaClient } from "../generated/prisma/client.ts";
import type { CurrentUser } from "../types/users.ts";

/** The organization comes from the database, never from the browser. */
export async function findCurrentUser(database: PrismaClient, id: string): Promise<CurrentUser | undefined> {
  const [row] = await database.$queryRaw<{ organizationId: string | null }[]>`
    SELECT organization_of_user(${id}) AS "organizationId"`;
  return row?.organizationId ? { id, organizationId: row.organizationId } : undefined;
}
