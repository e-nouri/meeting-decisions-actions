// Runs in the "migrate" container, as the owner of the tables. Running it again changes nothing.
import pg from "pg";
import { PgBoss } from "pg-boss";
import { requireEnv } from "../config/env.ts";
import { Queue } from "../types/queue.ts";

const connectionString = requireEnv("MIGRATION_DATABASE_URL");

const boss = new PgBoss({ connectionString, supervise: false, schedule: false });
boss.on("error", (error) => console.error("queue error:", error.message));
await boss.start();
if (!(await boss.getQueue(Queue.Extract))) {
  await boss.createQueue(Queue.Extract, { retryLimit: 3, retryDelay: 10, retryBackoff: true, expireInSeconds: 3600 });
}
await boss.stop();

const client = new pg.Client({ connectionString });
await client.connect();
await client.query(`
  GRANT USAGE ON SCHEMA pgboss TO app;
  GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA pgboss TO app;
`);
await client.end();
console.log("queue ready");
