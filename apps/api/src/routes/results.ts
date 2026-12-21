import type { FastifyInstance } from "fastify";
import type { PrismaClient } from "../generated/prisma/client.ts";
import { findExtraction, listActions, listDecisions, listMeetingResults } from "../results/list-results.ts";
import { ApiRoute } from "../types/api.ts";
import { MeetingResultsQuery, ResultsQuery } from "../types/results.ts";
import { requireUser } from "./current-user.ts";
import { notFound } from "./errors.ts";
import { parseQuery } from "./query.ts";

type OneMeeting = { Params: { meetingId: string } };

export function resultRoutes(app: FastifyInstance, database: PrismaClient) {
  app.get(ApiRoute.Actions, async (request) => {
    const user = await requireUser(database, request);
    return listActions(database, user, parseQuery(ResultsQuery, request));
  });

  app.get(ApiRoute.Decisions, async (request) => {
    const user = await requireUser(database, request);
    return listDecisions(database, user, parseQuery(ResultsQuery, request));
  });

  app.get<OneMeeting>(ApiRoute.MeetingResults, async (request) => {
    const user = await requireUser(database, request);
    const query = parseQuery(MeetingResultsQuery, request);
    const page = await listMeetingResults(database, user, request.params.meetingId, query);
    if (!page) throw notFound();
    return page;
  });

  app.get<OneMeeting>(ApiRoute.Extraction, async (request) => {
    const user = await requireUser(database, request);
    const found = await findExtraction(database, user, request.params.meetingId);
    if (!found) throw notFound();
    return found;
  });
}
