import type { FastifyInstance } from "fastify";
import type { PrismaClient } from "../generated/prisma/client.ts";
import { findExtraction, listActions, listDecisions, listMeetingResults } from "../results/list-results.ts";
import { addResult, changeResult } from "../results/change-results.ts";
import { startExtraction } from "../results/start-extraction.ts";
import { ApiRoute } from "../types/api.ts";
import { MeetingResultsQuery, NewResult, ResultChange, ResultsQuery } from "../types/results.ts";
import { requireUser } from "./current-user.ts";
import { parseBody, parseQuery } from "./query.ts";
import { refuse } from "./refuse.ts";

type OneMeeting = { Params: { meetingId: string } };
type OneResult = { Params: { resultId: string } };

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
    if (!page) throw await refuse(database, user, { meetingId: request.params.meetingId });
    return page;
  });

  app.post<OneMeeting>(ApiRoute.MeetingResults, async (request, reply) => {
    const user = await requireUser(database, request);
    const result = await addResult(database, user, request.params.meetingId, parseBody(NewResult, request));
    if (!result) throw await refuse(database, user, { meetingId: request.params.meetingId });
    return reply.code(201).send(result);
  });

  app.patch<OneResult>(ApiRoute.Result, async (request) => {
    const user = await requireUser(database, request);
    const result = await changeResult(database, user, request.params.resultId, parseBody(ResultChange, request));
    if (!result) throw await refuse(database, user, { resultId: request.params.resultId });
    return result;
  });

  app.get<OneMeeting>(ApiRoute.Extraction, async (request) => {
    const user = await requireUser(database, request);
    const found = await findExtraction(database, user, request.params.meetingId);
    if (!found) throw await refuse(database, user, { meetingId: request.params.meetingId });
    return found;
  });

  app.post<OneMeeting>(ApiRoute.Extraction, async (request, reply) => {
    const user = await requireUser(database, request);
    const { meetingId } = request.params;
    if (!(await startExtraction(database, user, meetingId))) throw await refuse(database, user, { meetingId });
    return reply.code(202).send(await findExtraction(database, user, meetingId));
  });
}
