import type { FastifyInstance } from "fastify";
import type { PrismaClient } from "../generated/prisma/client.ts";
import { listColleagues, setShare } from "../meetings/shares.ts";
import { ApiRoute } from "../types/api.ts";
import { requireUser } from "./current-user.ts";
import { refuse } from "./refuse.ts";

type OneMeeting = { Params: { meetingId: string } };
type OneShare = { Params: { meetingId: string; userId: string } };

export function shareRoutes(app: FastifyInstance, database: PrismaClient) {
  app.get<OneMeeting>(ApiRoute.Shares, async (request) => {
    const user = await requireUser(database, request);
    const colleagues = await listColleagues(database, user, request.params.meetingId);
    if (!colleagues) throw await refuse(database, user, { meetingId: request.params.meetingId });
    return colleagues;
  });

  app.put<OneShare>(ApiRoute.Share, async (request, reply) => {
    const user = await requireUser(database, request);
    const { meetingId, userId: colleagueId } = request.params;
    const isDone = await setShare(database, user, meetingId, colleagueId, true);
    if (!isDone) throw await refuse(database, user, { meetingId, colleagueId });
    return reply.code(204).send();
  });

  app.delete<OneShare>(ApiRoute.Share, async (request, reply) => {
    const user = await requireUser(database, request);
    const { meetingId, userId: colleagueId } = request.params;
    const isDone = await setShare(database, user, meetingId, colleagueId, false);
    if (!isDone) throw await refuse(database, user, { meetingId, colleagueId });
    return reply.code(204).send();
  });
}
