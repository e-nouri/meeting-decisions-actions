import { forOrganization } from "../database/client.ts";
import { ExtractionStatus, type Prisma, type PrismaClient, ResultKind } from "../generated/prisma/client.ts";
import { canOpen } from "../meetings/access.ts";
import { type Page, type PageQuery, toRange } from "../types/page.ts";
import type { ExtractionState, MeetingResultsQuery, ResultItem, ResultsQuery } from "../types/results.ts";
import type { CurrentUser } from "../types/users.ts";
import { approvedFor, toResultItem, visibleTo, withDetails } from "./visible.ts";

type Order = Prisma.ResultOrderByWithRelationInput[];

async function listPage(
  database: PrismaClient,
  user: CurrentUser,
  where: Prisma.ResultWhereInput,
  orderBy: Order,
  query: PageQuery,
): Promise<Page<ResultItem>> {
  const { rows, total } = await forOrganization(database, user.organizationId, async (transaction) => ({
    rows: await transaction.result.findMany({ where, orderBy, include: withDetails, ...toRange(query) }),
    total: await transaction.result.count({ where }),
  }));
  return { items: rows.map((row) => toResultItem(row, user.id)), total };
}

function matches(search: string): Prisma.ResultWhereInput {
  if (!search) return {};
  const contains = { contains: search, mode: "insensitive" } as const;
  return { OR: [{ text: contains }, { meeting: { title: contains } }] };
}

/** The actions of the user in all their meetings: the oldest due date first, the finished ones last. */
export function listActions(database: PrismaClient, user: CurrentUser, query: ResultsQuery) {
  const where = { AND: [approvedFor(user.id), matches(query.search)], kind: ResultKind.action, ownerId: user.id };
  const orderBy: Order = [
    { doneAt: { sort: "asc", nulls: "first" } },
    { dueDate: { sort: "asc", nulls: "last" } },
    { id: "asc" },
  ];
  return listPage(database, user, where, orderBy, query);
}

/** The decisions of all the meetings of the user, the newest meeting first. */
export function listDecisions(database: PrismaClient, user: CurrentUser, query: ResultsQuery) {
  const where = { AND: [approvedFor(user.id), matches(query.search)], kind: ResultKind.decision };
  const orderBy: Order = [{ meeting: { startedAt: "desc" } }, { turnPosition: "asc" }, { id: "asc" }];
  return listPage(database, user, where, orderBy, query);
}

/** The results of one meeting, in the order of the meeting. Undefined if the user cannot open it. */
export async function listMeetingResults(
  database: PrismaClient,
  user: CurrentUser,
  meetingId: string,
  query: MeetingResultsQuery,
): Promise<Page<ResultItem> | undefined> {
  if (!(await findExtraction(database, user, meetingId))) return undefined;
  const orderBy: Order = [{ turnPosition: { sort: "asc", nulls: "last" } }, { createdAt: "asc" }, { id: "asc" }];
  return listPage(database, user, { AND: visibleTo(user.id), meetingId, kind: query.kind }, orderBy, query);
}

/** The state of the extraction: null if nobody started it. Undefined if the user cannot open the meeting. */
export async function findExtraction(
  database: PrismaClient,
  user: CurrentUser,
  meetingId: string,
): Promise<{ extraction: ExtractionState | null } | undefined> {
  const meeting = await forOrganization(database, user.organizationId, (transaction) =>
    transaction.meeting.findFirst({
      where: { id: meetingId, AND: canOpen(user.id) },
      select: {
        extraction: {
          select: {
            status: true,
            model: true,
            inputTokens: true,
            outputTokens: true,
            costUsd: true,
            failure: true,
            updatedAt: true,
            partCount: true,
            _count: { select: { parts: true } },
          },
        },
      },
    }),
  );
  if (!meeting?.extraction) return meeting ? { extraction: null } : undefined;
  const { _count, partCount, costUsd, ...extraction } = meeting.extraction;
  // The saved parts go away at the end of the extraction.
  const done = extraction.status === ExtractionStatus.done ? partCount : _count.parts;
  return { extraction: { ...extraction, cost: costUsd?.toNumber() ?? null, parts: { done, total: partCount } } };
}
