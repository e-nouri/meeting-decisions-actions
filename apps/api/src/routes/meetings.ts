import type { FastifyInstance } from "fastify";
import type { PrismaClient } from "../generated/prisma/client.ts";
import { listMeetings } from "../meetings/list-meetings.ts";
import { ApiRoute } from "../types/api.ts";
import { requireUser } from "./current-user.ts";

export function meetingRoutes(app: FastifyInstance, database: PrismaClient) {
  app.get(ApiRoute.Meetings, async (request) => listMeetings(database, await requireUser(database, request)));
}
