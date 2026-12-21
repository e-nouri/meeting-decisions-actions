import { forOrganization } from "../database/client.ts";
import {
  ExtractionStatus,
  type Prisma,
  type PrismaClient,
  ResultOrigin,
  ResultStatus,
} from "../generated/prisma/client.ts";
import type { Models } from "../models/client.ts";
import { answerSchema, Found, type MeetingContext } from "../types/extraction.ts";
import { Model } from "../types/models.ts";
import type { ExtractJob } from "../types/queue.ts";
import { checkAnswer } from "./check.ts";
import { instructionsFor, toText } from "./prompt.ts";
import { type Part, splitTranscript } from "./split.ts";

type People = Map<string, string | null>;

/**
 * Finds the decisions and the actions of one meeting. It can run twice for the same job:
 * it reads the saved parts first, and it replaces the results in one transaction.
 */
export async function runExtraction(database: PrismaClient, models: Models, job: ExtractJob): Promise<void> {
  const { meetingId, organizationId } = job;
  const inOrganization = <T>(run: (transaction: Prisma.TransactionClient) => Promise<T>) =>
    forOrganization(database, organizationId, run);

  const { context, people, parts, saved } = await inOrganization((transaction) => begin(transaction, meetingId));
  for (const [position, part] of parts.entries()) {
    if (saved.has(position)) continue;
    // No transaction here: a model call can take minutes.
    const { value, tokens } = await models.extract({
      instructions: instructionsFor(context),
      text: textOf(part),
      schema: answerSchema(context.people),
    });
    const found = checkAnswer(value, part, context);
    saved.set(position, found);
    await inOrganization(async (transaction) => {
      await transaction.extractionPart.create({ data: { meetingId, organizationId, position, found } });
      await transaction.extraction.update({
        where: { meetingId },
        data: { inputTokens: { increment: tokens.input }, outputTokens: { increment: tokens.output } },
      });
    });
  }
  const found = [...saved.values()].flat();
  await inOrganization((transaction) => finish(transaction, job, found, people));
}

/** The reason is one of our own short texts, never the text of an error. */
export async function failExtraction(database: PrismaClient, job: ExtractJob, failure: string): Promise<void> {
  await forOrganization(database, job.organizationId, (transaction) =>
    transaction.extraction.update({
      where: { meetingId: job.meetingId },
      data: { status: ExtractionStatus.failed, failure },
    }),
  );
}

/** Exported for the evaluation of the prompt. */
export const textOf = ({ before, turns }: Part) =>
  before.length === 0
    ? toText(turns)
    : `Already read, only to understand:\n${toText(before)}\n\nFind the decisions and the actions here:\n${toText(turns)}`;

async function begin(transaction: Prisma.TransactionClient, meetingId: string) {
  const meeting = await transaction.meeting.findUniqueOrThrow({
    where: { id: meetingId },
    include: {
      owner: true,
      participants: { include: { user: true } },
      turns: { orderBy: { position: "asc" } },
      extraction: { include: { parts: true } },
    },
  });
  const parts = splitTranscript(meeting.turns);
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
  const saved = new Map(meeting.extraction?.parts.map(({ position, found }) => [position, Found.array().parse(found)]));
  return { context, people, parts, saved };
}

/** Each new result waits for a person: nothing judges the results yet. */
async function finish(transaction: Prisma.TransactionClient, job: ExtractJob, found: Found[], people: People) {
  const { meetingId, organizationId } = job;
  const extracted = { meetingId, origin: ResultOrigin.extraction };
  await transaction.result.deleteMany({ where: { ...extracted, editedAt: null } });
  // What a person corrected, approved or rejected stays, and does not come back a second time.
  const kept = await transaction.result.findMany({ where: extracted });
  const isKept = ({ kind, turn }: Found) => kept.some((row) => row.kind === kind && row.turnPosition === turn);

  await transaction.result.createMany({
    data: found
      .filter((result) => !isKept(result))
      .map(({ kind, turn, text, owner, dueDate, quote }) => {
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
          status: ResultStatus.waiting,
        };
      }),
  });
  await transaction.extractionPart.deleteMany({ where: { meetingId } });
  await transaction.extraction.update({ where: { meetingId }, data: { status: ExtractionStatus.done, failure: null } });
}
