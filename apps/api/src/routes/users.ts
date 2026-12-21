import type { FastifyInstance } from "fastify";
import type { PrismaClient } from "../generated/prisma/client.ts";
import { ApiRoute } from "../types/api.ts";
import { listLoginUsers } from "../users/login-users.ts";

export function userRoutes(app: FastifyInstance, database: PrismaClient) {
  app.get(ApiRoute.Users, () => listLoginUsers(database));
}
