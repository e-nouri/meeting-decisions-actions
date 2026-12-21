import type { FastifyInstance } from "fastify";
import { ExtractionStatus, type PrismaClient } from "../generated/prisma/client.ts";
import type { SendExtractJob } from "../queue/client.ts";
import { findExtraction } from "../results/list-results.ts";
import { startExtraction } from "../results/start-extraction.ts";
import { ApiRoute } from "../types/api.ts";
import { requireUser } from "./current-user.ts";
import { refuse } from "./refuse.ts";

type OneMeeting = { Params: { meetingId: string } };

export function extractionRoutes(app: FastifyInstance, database: PrismaClient, sendJob: SendExtractJob) {
  app.get<OneMeeting>(ApiRoute.Extraction, async (request) => {
    const user = await requireUser(database, request);
    const { meetingId } = request.params;
    const found = await findExtraction(database, user, meetingId);
    if (!found) throw await refuse(database, user, { meetingId });
    return found;
  });

  // 202: the worker does the work later. The browser asks for the state until it ends. 409: the extraction is blocked.
  app.post<OneMeeting>(ApiRoute.Extraction, async (request, reply) => {
    const user = await requireUser(database, request);
    const { meetingId } = request.params;
    if (!(await startExtraction(database, sendJob, user, meetingId))) throw await refuse(database, user, { meetingId });
    const found = await findExtraction(database, user, meetingId);
    return reply.code(found?.extraction?.status === ExtractionStatus.blocked ? 409 : 202).send(found);
  });
}
