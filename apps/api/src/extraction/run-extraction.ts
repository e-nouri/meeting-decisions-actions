import { forOrganization } from "../database/client.ts";
import {
  ExtractionStatus,
  type Prisma,
  type PrismaClient,
  ResultKind,
  ResultOrigin,
  ResultStatus,
} from "../generated/prisma/client.ts";
import { ModelError, type Models } from "../models/client.ts";
import { addTokens, noTokens } from "../models/tokens.ts";
import { answerSchema, type Found, Judged, type MeetingContext } from "../types/extraction.ts";
import { Model, type Tokens } from "../types/models.ts";
import type { ExtractJob } from "../types/queue.ts";
import { MINIMUM_CONFIDENCE } from "../types/results.ts";
import { checkAnswer } from "./check.ts";
import { judgeResult } from "./judge.ts";
import { instructionsFor, toText } from "./prompt.ts";
import { type Part, splitTranscript } from "./split.ts";

/** After this number of failed runs, a user cannot start the extraction again: each run can use tokens. */
const MAXIMUM_FAILED_RUNS = 3;

type People = Map<string, string | null>;

/**
 * Finds the decisions and the actions of one meeting. It can run twice for the same job:
 * it reads the saved parts first, and it replaces the results in one transaction.
 */
export async function runExtraction(
  database: PrismaClient,
  models: Models,
  job: ExtractJob,
  split = splitTranscript,
): Promise<void> {
  const { meetingId, organizationId } = job;
  const inOrganization = <T>(run: (transaction: Prisma.TransactionClient) => Promise<T>) =>
    forOrganization(database, organizationId, run);

  const { context, people, parts, saved } = await inOrganization((transaction) => begin(transaction, meetingId, split));
  const judge = openJudge(models, context);
  for (const [position, part] of parts.entries()) {
    if (saved.has(position)) continue;
    // No transaction here: a model call can take minutes.
    const { value, tokens: extractTokens } = await models.extract({
      instructions: instructionsFor(context),
      text: textOf(part),
      schema: answerSchema(context.people),
    });
    let tokens = extractTokens;
    const found: Judged[] = [];
    for (const result of checkAnswer(value, part, context)) {
      const { confidence, tokens: judgeTokens } = await judge(result, part);
      found.push({ ...result, confidence });
      tokens = addTokens(tokens, judgeTokens);
    }
    saved.set(position, found);
    await inOrganization(async (transaction) => {
      await transaction.extractionPart.create({ data: { meetingId, organizationId, position, found } });
      await transaction.extraction.update({
        where: { meetingId },
        data: {
          inputTokens: { increment: tokens.input },
          outputTokens: { increment: tokens.output },
          // In SQL, null plus a number stays null.
          costUsd: tokens.cost === null ? null : { increment: tokens.cost },
        },
      });
    });
  }
  const found = [...saved.values()].flat();
  await inOrganization((transaction) => finish(transaction, job, found, people));
}

/** Clef can be off: then the results wait for a person, and the extraction does not fail. We do not ask it again in this run. */
function openJudge(models: Models, context: MeetingContext) {
  let isOff = false;
  const noAnswer = { confidence: null, tokens: noTokens };
  return async (found: Found, part: Part): Promise<{ confidence: number | null; tokens: Tokens }> => {
    if (isOff) return noAnswer;
    try {
      return await judgeResult(models, found, part, context);
    } catch (error) {
      if (!(error instanceof ModelError)) throw error;
      console.error(`Clef does not answer, the results wait for a person: ${error.message}`);
      isOff = true;
      return noAnswer;
    }
  };
}

/**
 * The reason is one of our own short texts, never the text of an error. A finished extraction does not change.
 * It is blocked when a new run would fail again, or when too many runs failed.
 */
export async function failExtraction(database: PrismaClient, job: ExtractJob, failure: string, willFailAgain = false): Promise<void> {
  const { meetingId, organizationId } = job;
  await forOrganization(database, organizationId, async (transaction) => {
    await transaction.extraction.updateMany({
      where: { meetingId, status: { in: [ExtractionStatus.queued, ExtractionStatus.running] } },
      data: { status: willFailAgain ? ExtractionStatus.blocked : ExtractionStatus.failed, failure, failedRuns: { increment: 1 } },
    });
    await transaction.extraction.updateMany({
      where: { meetingId, status: ExtractionStatus.failed, failedRuns: { gte: MAXIMUM_FAILED_RUNS } },
      data: { status: ExtractionStatus.blocked },
    });
  });
}

/** Exported for the evaluation of the prompt. */
export const textOf = ({ before, turns }: Part) =>
  before.length === 0
    ? toText(turns)
    : `Already read, only to understand:\n${toText(before)}\n\nFind the decisions and the actions here:\n${toText(turns)}`;

async function begin(transaction: Prisma.TransactionClient, meetingId: string, split: typeof splitTranscript) {
  const meeting = await transaction.meeting.findUniqueOrThrow({
    where: { id: meetingId },
    include: {
      owner: true,
      participants: { include: { user: true } },
      turns: { orderBy: { position: "asc" } },
      extraction: { include: { parts: true } },
    },
  });
  const parts = split(meeting.turns);
  await transaction.extraction.update({
    where: { meetingId },
    data: { status: ExtractionStatus.running, model: Model.Extract, partCount: parts.length },
  });

  // commands/load-data.ts checks this shape before it saves it.
  const visitors = meeting.externalParticipants as { name: string }[];
  // The id is null for a person who is not a user.
  const people: People = new Map([
    ...visitors.map(({ name }) => [name, null] as const),
    ...[meeting.owner, ...meeting.participants.map(({ user }) => user)].map(({ name, id }) => [name, id] as const),
  ]);
  const { title, startedAt, languages } = meeting;
  const context: MeetingContext = { title, startedAt, languages, people: [...people.keys()] };
  const saved = new Map(meeting.extraction?.parts.map(({ position, found }) => [position, Judged.array().parse(found)]));
  return { context, people, parts, saved };
}

/** Only a sure result with an owner is approved. Each other one waits for a person. */
const statusOf = ({ kind, owner, confidence }: Judged) =>
  confidence !== null && confidence >= MINIMUM_CONFIDENCE && (kind === ResultKind.decision || owner !== null)
    ? ResultStatus.approved
    : ResultStatus.waiting;

async function finish(transaction: Prisma.TransactionClient, job: ExtractJob, found: Judged[], people: People) {
  const { meetingId, organizationId } = job;
  const extracted = { meetingId, origin: ResultOrigin.extraction };
  await transaction.result.deleteMany({ where: { ...extracted, editedAt: null } });
  // What a person corrected, approved or rejected stays, and does not come back a second time.
  const kept = await transaction.result.findMany({ where: extracted });
  const isKept = ({ kind, turn }: Judged) => kept.some((row) => row.kind === kind && row.turnPosition === turn);

  await transaction.result.createMany({
    data: found
      .filter((result) => !isKept(result))
      .map((result) => {
        const { kind, turn, text, owner, dueDate, quote, confidence } = result;
        const ownerId = owner === null ? null : (people.get(owner) ?? null);
        return {
          ...extracted,
          organizationId,
          kind,
          text,
          quote,
          ownerId,
          ownerName: ownerId === null ? owner : null,
          dueDate: dueDate === null ? null : new Date(dueDate),
          turnPosition: turn,
          confidence,
          status: statusOf(result),
        };
      }),
  });
  await transaction.extractionPart.deleteMany({ where: { meetingId } });
  await transaction.extraction.update({ where: { meetingId }, data: { status: ExtractionStatus.done, failure: null } });
}
