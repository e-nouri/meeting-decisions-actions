import Fastify from "fastify";
import type { PrismaClient } from "./generated/prisma/client.ts";
import { hideInternalErrors } from "./routes/errors.ts";
import { healthRoutes } from "./routes/health.ts";
import { userRoutes } from "./routes/users.ts";

/** Puts the routes together. commands/server.ts starts it. */
export function buildApp(database: PrismaClient) {
  const app = Fastify();
  hideInternalErrors(app);
  healthRoutes(app);
  userRoutes(app, database);
  return app;
}
