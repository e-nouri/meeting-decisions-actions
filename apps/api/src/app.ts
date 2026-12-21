import Fastify from "fastify";
import type { PrismaClient } from "./generated/prisma/client.ts";
import { noQueue, type SendExtractJob } from "./queue/client.ts";
import { hideInternalErrors } from "./routes/errors.ts";
import { extractionRoutes } from "./routes/extraction.ts";
import { healthRoutes } from "./routes/health.ts";
import { meetingRoutes } from "./routes/meetings.ts";
import { resultRoutes } from "./routes/results.ts";
import { shareRoutes } from "./routes/shares.ts";
import { userRoutes } from "./routes/users.ts";

/** Puts the routes together. commands/server.ts starts it. */
export function buildApp(database: PrismaClient, sendJob: SendExtractJob = noQueue) {
  const app = Fastify();
  hideInternalErrors(app);
  healthRoutes(app);
  userRoutes(app, database);
  meetingRoutes(app, database);
  resultRoutes(app, database);
  extractionRoutes(app, database, sendJob);
  shareRoutes(app, database);
  return app;
}
