import type { FastifyInstance } from "fastify";
import type { PrismaClient } from "../generated/prisma/client.ts";
import { findMeeting } from "../meetings/find-meeting.ts";
import { listMeetings } from "../meetings/list-meetings.ts";
import { ApiRoute } from "../types/api.ts";
import { requireUser } from "./current-user.ts";
import { notFound } from "./errors.ts";

type OneMeeting = { Params: { meetingId: string } };

export function meetingRoutes(app: FastifyInstance, database: PrismaClient) {
  app.get(ApiRoute.Meetings, async (request) => listMeetings(database, await requireUser(database, request)));

  app.get<OneMeeting>(ApiRoute.Meeting, async (request) => {
    const user = await requireUser(database, request);
    const meeting = await findMeeting(database, user, request.params.meetingId);
    if (!meeting) throw notFound();
    return meeting;
  });
}
