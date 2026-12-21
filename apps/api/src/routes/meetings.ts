import type { FastifyInstance } from "fastify";
import type { PrismaClient } from "../generated/prisma/client.ts";
import { findMeeting } from "../meetings/find-meeting.ts";
import { findTranscript } from "../meetings/find-transcript.ts";
import { listMeetings } from "../meetings/list-meetings.ts";
import { ApiRoute } from "../types/api.ts";
import { MeetingsQuery } from "../types/meetings.ts";
import { PageQuery } from "../types/page.ts";
import { requireUser } from "./current-user.ts";
import { parseQuery } from "./query.ts";
import { refuse } from "./refuse.ts";

type OneMeeting = { Params: { meetingId: string } };

export function meetingRoutes(app: FastifyInstance, database: PrismaClient) {
  app.get(ApiRoute.Meetings, async (request) => {
    const user = await requireUser(database, request);
    return listMeetings(database, user, parseQuery(MeetingsQuery, request));
  });

  app.get<OneMeeting>(ApiRoute.Meeting, async (request) => {
    const user = await requireUser(database, request);
    const meeting = await findMeeting(database, user, request.params.meetingId);
    if (!meeting) throw await refuse(database, user, { meetingId: request.params.meetingId });
    return meeting;
  });

  app.get<OneMeeting>(ApiRoute.Transcript, async (request) => {
    const user = await requireUser(database, request);
    const query = parseQuery(PageQuery, request);
    const page = await findTranscript(database, user, request.params.meetingId, query);
    if (!page) throw await refuse(database, user, { meetingId: request.params.meetingId });
    return page;
  });
}
