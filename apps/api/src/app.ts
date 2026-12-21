import Fastify from "fastify";
import type { PrismaClient } from "./generated/prisma/client.ts";
import { ApiRoute } from "./types/api.ts";
import { listLoginUsers } from "./users/login-users.ts";

export function buildApp(database: PrismaClient) {
  const app = Fastify();
  app.get(ApiRoute.Health, async () => ({ status: "ok" }));
  app.get(ApiRoute.Users, () => listLoginUsers(database));
  return app;
}
