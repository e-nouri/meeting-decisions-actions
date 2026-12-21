import { fromPrisma, PgBoss } from "pg-boss";
import type { Prisma } from "../generated/prisma/client.ts";
import { type ExtractJob, Queue } from "../types/queue.ts";

/** The queue as the application sees it. It cannot create or change the tables: see commands/setup-queue.ts. */
export function openQueue(connectionString: string): PgBoss {
  const boss = new PgBoss({
    connectionString,
    migrate: false,
    createSchema: false,
    // How often it looks for the jobs of a dead worker.
    superviseIntervalSeconds: 30,
    monitorIntervalSeconds: 30,
  });
  boss.on("error", (error) => console.error("queue error:", error.message));
  return boss;
}

/** Adds the job in the transaction of the caller, so the job and the state of the extraction are saved together. */
export type SendExtractJob = (transaction: Prisma.TransactionClient, job: ExtractJob) => Promise<unknown>;

export const sendTo =
  (queue: PgBoss): SendExtractJob =>
  (transaction, job) =>
    queue.send(Queue.Extract, job, { db: fromPrisma(transaction) });

/** For the tests that start no extraction. */
export const noQueue: SendExtractJob = () => Promise.reject(new Error("This application has no queue"));
