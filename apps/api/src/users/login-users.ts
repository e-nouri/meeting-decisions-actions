import { z } from "zod";
import type { PrismaClient } from "../generated/prisma/client.ts";
import { LoginUser } from "../types/users.ts";

/** The users of all the organizations, for the login. The only query that runs without an organization. */
export async function listLoginUsers(database: PrismaClient): Promise<LoginUser[]> {
  return z.array(LoginUser).parse(await database.$queryRaw`SELECT * FROM login_users()`);
}
