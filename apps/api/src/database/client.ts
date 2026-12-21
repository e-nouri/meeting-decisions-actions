import { PrismaPg } from "@prisma/adapter-pg";
import { type Prisma, PrismaClient } from "../generated/prisma/client.ts";

export function openDatabase(connectionString: string, maxConnections = 10): PrismaClient {
  return new PrismaClient({ adapter: new PrismaPg({ connectionString, max: maxConnections }) });
}

/**
 * Runs the queries for one organization. This is the only way to read the data: without it,
 * row-level security makes each table look empty.
 * Do not wait for a model inside "run": the transaction keeps a connection open.
 */
export function forOrganization<T>(
  database: PrismaClient,
  organizationId: string,
  run: (transaction: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  return database.$transaction(async (transaction) => {
    // "true" ends the setting with the transaction. The next user of the connection does not get it.
    await transaction.$queryRaw`SELECT set_config('app.organization_id', ${organizationId}, true)`;
    return run(transaction);
  });
}
