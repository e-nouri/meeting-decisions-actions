// Runs in the "migrate" container, as the owner of the tables. It loads results that a person wrote,
// so that the screens have data before the extraction exists. The model of these extractions is "fake".
import { readFile } from "node:fs/promises";
import { z } from "zod";
import { requireEnv } from "../config/env.ts";
import { openDatabase } from "../database/client.ts";
import {
  ExtractionStatus,
  type Prisma,
  ResultKind,
  ResultOrigin,
  ResultStatus,
} from "../generated/prisma/client.ts";
import { MINIMUM_CONFIDENCE } from "../types/results.ts";

const FAKE_MODEL = "fake";

const FakeResults = z.array(
  z.strictObject({
    meetingId: z.string(),
    status: z.enum(ExtractionStatus),
    inputTokens: z.int(),
    outputTokens: z.int(),
    failure: z.string().optional(),
    results: z.array(
      z.strictObject({
        kind: z.enum(ResultKind),
        text: z.string(),
        ownerId: z.string().optional(),
        ownerName: z.string().optional(),
        dueDate: z.iso.date().nullish(),
        quote: z.string(),
        confidence: z.number().min(0).max(1),
      }),
    ),
  }),
);

const file = new URL("../../data/fake-results.json", import.meta.url);
const extractions = FakeResults.parse(JSON.parse(await readFile(file, "utf8")));
const database = openDatabase(requireEnv("MIGRATION_DATABASE_URL"));
try {
  if ((await database.extraction.count()) > 0) {
    console.log("results already there");
  } else {
    const results: Prisma.ResultCreateManyInput[] = [];
    const organizations = new Map<string, string>();
    for (const { meetingId, results: found } of extractions) {
      const meeting = await database.meeting.findUniqueOrThrow({ where: { id: meetingId }, include: { turns: true } });
      organizations.set(meetingId, meeting.organizationId);
      for (const { dueDate, ...result } of found) {
        const turn = meeting.turns.find(({ text }) => text.includes(result.quote));
        if (!turn) throw new Error(`A quote is not in ${meetingId}`);
        results.push({
          ...result,
          meetingId,
          organizationId: meeting.organizationId,
          origin: ResultOrigin.extraction,
          status: result.confidence >= MINIMUM_CONFIDENCE ? ResultStatus.approved : ResultStatus.waiting,
          dueDate: dueDate ? new Date(dueDate) : null,
          turnPosition: turn.position,
        });
      }
    }
    await database.$transaction([
      database.extraction.createMany({
        data: extractions.map(({ results: _, ...extraction }) => ({
          ...extraction,
          organizationId: organizations.get(extraction.meetingId)!,
          model: FAKE_MODEL,
        })),
      }),
      database.result.createMany({ data: results }),
    ]);
    console.log(`loaded ${results.length} fake results for ${extractions.length} meetings`);
  }
} finally {
  await database.$disconnect();
}
