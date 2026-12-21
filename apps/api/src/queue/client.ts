import { PgBoss } from "pg-boss";

/** The queue as the application sees it. It cannot create or change the tables: see commands/setup-queue.ts. */
export function openQueue(connectionString: string): PgBoss {
  const boss = new PgBoss({ connectionString, migrate: false, createSchema: false });
  boss.on("error", (error) => console.error("queue error:", error.message));
  return boss;
}
