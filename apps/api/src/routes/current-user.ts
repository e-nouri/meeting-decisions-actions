import type { FastifyRequest } from "fastify";
import type { PrismaClient } from "../generated/prisma/client.ts";
import { USER_HEADER } from "../types/api.ts";
import type { CurrentUser } from "../types/users.ts";
import { findCurrentUser } from "../users/current-user.ts";
import { unknownUser } from "./errors.ts";

/** The user of this request. Without a known user, the request stops here. */
export async function requireUser(database: PrismaClient, request: FastifyRequest): Promise<CurrentUser> {
  const id = request.headers[USER_HEADER];
  const user = typeof id === "string" ? await findCurrentUser(database, id) : undefined;
  if (!user) throw unknownUser();
  return user;
}
