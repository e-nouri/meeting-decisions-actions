// A real database with the exercise data, and a fake model. It puts back what it changes. No other test changes m-008.
//   podman compose exec api node --test tests/extraction/extraction.test.ts
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { forOrganization, openDatabase } from "../../src/database/client.ts";
import { failExtraction, runExtraction } from "../../src/extraction/run-extraction.ts";
import type { Prisma } from "../../src/generated/prisma/client.ts";
import { ModelError, type Models } from "../../src/models/client.ts";
import { splitTranscript } from "../../src/extraction/split.ts";
import type { Answer, TurnText } from "../../src/types/extraction.ts";
import { ModelFailure, ModelRoute } from "../../src/types/models.ts";

const url = process.env.DATABASE_URL;
const organizationId = "org-trois-rivieres";
const meetingId = "m-008";
const yann = "u-209"; // a participant
const job = { organizationId, meetingId };

describe("the extraction", { skip: url ? false : "DATABASE_URL is not set" }, () => {
  const database = openDatabase(url ?? "", 4);
  const inOrganization = <T>(run: (transaction: Prisma.TransactionClient) => Promise<T>) =>
    forOrganization(database, organizationId, run);
  const state = () => inOrganization((transaction) => transaction.extraction.findUnique({ where: { meetingId }, include: { parts: true } }));
  const results = () => inOrganization((transaction) => transaction.result.findMany({ where: { meetingId }, orderBy: { turnPosition: "asc" } }));

  /** Clef gives the same probability to each question. Without one, it is off. */
  function fakeJudge(probability?: number) {
    let calls = 0;
    const judge = async ({ questions }: { questions: Record<string, { criteria?: object }> }) => {
      calls++;
      if (probability === undefined) throw new ModelError(ModelRoute.SystemOne, ModelFailure.Unavailable);
      const answers = Object.fromEntries(
        Object.entries(questions).map(([name, { criteria = {} }]) => [
          name,
          { probability, probabilities: Object.fromEntries(Object.keys(criteria).map((label) => [label, probability])) },
        ]),
      );
      return { answers, tokens: { input: 5, output: 0, cost: 0 } };
    };
    return { judge, calls: () => calls };
  }

  /** A Clairic that gives these answers, one for each call, with a Clef that is off. */
  function fakeModels(...answers: (Partial<Answer> | Error)[]) {
    let calls = 0;
    const extract = async () => {
      const answer = answers[calls++];
      if (!answer || answer instanceof Error) throw answer ?? new Error("One call too many");
      return { value: { decisions: [], actions: [], ...answer }, tokens: { input: 100, output: 10, cost: 0.002 } };
    };
    return { models: { extract, judge: fakeJudge().judge } as unknown as Models, calls: () => calls };
  }
  const decision = (turn: number, text: string) => ({ turn, text });

  let first: Prisma.ExtractionUpdateInput;
  before(async () => {
    const { status, model, partCount, inputTokens, outputTokens, costUsd } = (await state())!;
    first = { status, model, partCount, inputTokens, outputTokens, costUsd, failure: null, failedRuns: 0 };
    assert.deepEqual(await results(), [], "m-008 has nothing to extract: this test must not remove real results");
    await inOrganization((transaction) =>
      transaction.extraction.update({ where: { meetingId }, data: { status: "queued", inputTokens: 0, outputTokens: 0, costUsd: 0 } }),
    );
  });
  after(async () => {
    await inOrganization(async (transaction) => {
      await transaction.result.deleteMany({ where: { meetingId } });
      await transaction.extraction.update({ where: { meetingId }, data: first });
    });
    await database.$disconnect();
  });

  test("the results wait for a person, with a quote of the transcript, the tokens and the cost", async () => {
    const action = { turn: 2, text: "Rappeler", owner: "Yann Le Goff", dateWords: null, dueDate: null };
    const { models } = fakeModels({ decisions: [decision(1, "Un"), decision(999, "Inventée")], actions: [action] });
    await runExtraction(database, models, job);
    const rows = await results();
    assert.deepEqual(rows.map(({ kind, status, ownerId }) => [kind, status, ownerId]), [["decision", "waiting", null], ["action", "waiting", yann]]);
    const turn = await inOrganization((transaction) => transaction.turn.findFirst({ where: { meetingId, position: 1 } }));
    assert.equal(rows[0]?.quote, turn?.text);
    const { status, inputTokens, outputTokens, costUsd, parts } = (await state())!;
    assert.deepEqual([status, inputTokens, outputTokens, costUsd?.toNumber(), parts], ["done", 100, 10, 0.002, []]);
  });

  test("only what Clef is sure of is approved, and an action without an owner always waits", async () => {
    const action = { turn: 2, text: "Rappeler", owner: "Yann Le Goff", dateWords: null, dueDate: null };
    const answer = { decisions: [decision(1, "Un")], actions: [action, { ...action, turn: 3, owner: null }] };
    for (const [probability, expected] of [[0.9, ["approved", "approved", "waiting"]], [0.79, ["waiting", "waiting", "waiting"]]] as const) {
      await runExtraction(database, { ...fakeModels(answer).models, ...fakeJudge(probability) } as unknown as Models, job);
      const rows = await results();
      assert.deepEqual(rows.map(({ status }) => status), expected);
      assert.deepEqual(rows.map(({ confidence }) => confidence), [probability, probability, probability]);
    }
  });

  test("when Clef is off, the extraction ends, the results wait, and we ask only one time", async () => {
    const off = fakeJudge();
    const { models } = fakeModels({ decisions: [decision(1, "Un"), decision(2, "Deux")] });
    await runExtraction(database, { ...models, judge: off.judge } as unknown as Models, job);
    assert.deepEqual((await results()).map(({ status, confidence }) => [status, confidence]), [["waiting", null], ["waiting", null]]);
    assert.equal(off.calls(), 1);
  });

  test("a new extraction keeps what a person corrected or rejected, and does not add it again", async () => {
    const [first] = await results();
    await inOrganization((transaction) =>
      transaction.result.update({ where: { id: first!.id }, data: { text: "Corrigé", status: "rejected", editedAt: new Date() } }),
    );
    await runExtraction(database, fakeModels({ decisions: [decision(1, "Un"), decision(3, "Trois")] }).models, job);
    assert.deepEqual((await results()).map(({ text }) => text), ["Corrigé", "Trois"]);
  });

  test("a retry does not pay again for a part that is saved", async () => {
    const small = (turns: TurnText[]) => splitTranscript(turns, 300);
    const failure = new ModelError(ModelRoute.Chat, ModelFailure.Unavailable);
    const before = (await state())!.inputTokens;
    await assert.rejects(runExtraction(database, fakeModels({}, {}, failure).models, job, small), failure);
    const { status, parts, partCount } = (await state())!;
    assert.deepEqual([status, parts.map(({ position }) => position)], ["running", [0, 1]]);
    assert(partCount > 2);

    const second = fakeModels(...Array.from({ length: partCount - 2 }, () => ({})));
    await runExtraction(database, second.models, job, small);
    assert.equal(second.calls(), partCount - 2);
    const last = (await state())!;
    assert.deepEqual([last.status, last.parts, last.inputTokens - before], ["done", [], partCount * 100]);
  });

  test("when the worker died at each try, the state becomes failed, but a finished extraction does not change", async () => {
    await failExtraction(database, job, "the worker stopped");
    assert.equal((await state())?.status, "done");
    await inOrganization((transaction) => transaction.extraction.update({ where: { meetingId }, data: { status: "running" } }));
    await failExtraction(database, job, "the worker stopped");
    const { status, failure } = (await state())!;
    assert.deepEqual([status, failure], ["failed", "the worker stopped"]);
  });

  test("an extraction is blocked after three failed runs, or at once when a new run would fail again", async () => {
    const setRunning = (data: Prisma.ExtractionUpdateInput = {}) =>
      inOrganization((transaction) => transaction.extraction.update({ where: { meetingId }, data: { ...data, status: "running" } }));
    await setRunning({ failedRuns: 0 });
    for (const expected of ["failed", "failed", "blocked"]) {
      await setRunning();
      await failExtraction(database, job, ModelFailure.Unavailable);
      assert.equal((await state())?.status, expected);
    }
    await setRunning({ failedRuns: 0 });
    await failExtraction(database, job, ModelFailure.WrongShape, true);
    assert.equal((await state())?.status, "blocked");
  });
});
