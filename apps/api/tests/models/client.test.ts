import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { type TestContext, test } from "node:test";
import { inspect } from "node:util";
import { z } from "zod";
import { ModelError, openModels } from "../../src/models/client.ts";
import { Model, ModelFailure, ModelRoute, QuestionType } from "../../src/types/models.ts";

const SECRET = "Le salaire proposé est de 52 000 euros";
const schema = z.object({ actions: z.array(z.string()) });
const extraction = { instructions: "Find the actions.", text: SECRET, schema };
const gate = {
  state: SECRET,
  questions: {
    committed: { type: QuestionType.YesNo, instructions: "Does a person accept to do this?" },
    owner: { type: QuestionType.Choice, instructions: "Who does it?", criteria: { lea: "Léa", none: "not clear" } },
  },
} as const;

/** A LiteLLM that gives one fixed answer and keeps the last request. No model runs. */
async function fakeLiteLLM(t: TestContext, answer: unknown, options: { status?: number; silent?: boolean; cost?: string } = {}) {
  const seen: { path?: string; key?: string; body?: any; calls: number } = { calls: 0 };
  const server = createServer(async (request, response) => {
    let body = "";
    for await (const chunk of request) body += chunk;
    Object.assign(seen, { calls: seen.calls + 1, path: request.url, key: request.headers.authorization, body: JSON.parse(body) });
    if (options.silent) return;
    response.writeHead(options.status ?? 200, { "content-type": "application/json", ...(options.cost && { "x-litellm-response-cost": options.cost }) }).end(typeof answer === "string" ? answer : JSON.stringify(answer));
  });
  await new Promise<void>((ready) => server.listen(0, "127.0.0.1", ready));
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return { seen, models: openModels({ url, key: "test-key", timeoutMs: options.silent ? 100 : 5_000 }) };
}

const chat = (content: string, finish_reason = "stop") => ({
  choices: [{ finish_reason, message: { content } }],
  usage: { prompt_tokens: 100, completion_tokens: 20 },
});
const judged = (owner: object) => ({
  answers: { committed: { type: "noul", noul: 0.9 }, owner },
  usage: { input_tokens: 50, output_tokens: 2 },
});
const lea = { type: QuestionType.Choice, choice: "lea", confidence: 0.8, probabilities: { lea: 0.8, none: 0.2 } };

test("extract sends the schema to the extract model and gives the value and the tokens", async (t) => {
  const { seen, models } = await fakeLiteLLM(t, chat('{"actions":["Call Paul"]}'));
  assert.deepEqual(await models.extract(extraction), {
    value: { actions: ["Call Paul"] },
    tokens: { input: 100, output: 20, cost: null },
  });
  assert.equal(seen.path, ModelRoute.Chat);
  assert.equal(seen.key, "Bearer test-key");
  assert.equal(seen.body.model, Model.Extract);
  assert.deepEqual(seen.body.response_format.json_schema.schema.required, ["actions"]);
});

test("extract keeps the transcript out of the instructions", async (t) => {
  const { seen, models } = await fakeLiteLLM(t, chat('{"actions":[]}'));
  await models.extract(extraction);
  assert.deepEqual(seen.body.messages, [
    { role: "system", content: "Find the actions." },
    { role: "user", content: SECRET },
  ]);
});

test("judge sends the questions to the judge model and gives the probabilities", async (t) => {
  const { seen, models } = await fakeLiteLLM(t, judged(lea));
  const { answers, tokens } = await models.judge(gate);
  assert.equal(answers.committed.probability, 0.9);
  assert.equal(answers.owner.choice, "lea");
  assert.deepEqual(tokens, { input: 50, output: 2, cost: null });
  assert.equal(seen.path, ModelRoute.SystemOne);
  // "noul" is the word of the System One API for a yes or no question.
  const { committed, owner } = gate.questions;
  assert.deepEqual(seen.body, {
    model: Model.Judge,
    state: SECRET,
    questions: { committed: { ...committed, type: "noul" }, owner },
  });
});

const refused: [string, ModelFailure, unknown, { status?: number; silent?: boolean }?][] = [
  ["an error status that repeats the transcript", ModelFailure.Refused, { error: SECRET }, { status: 400 }],
  ["an error of the server, without a second try", ModelFailure.Refused, { error: SECRET }, { status: 500 }],
  ["an answer that is not JSON", ModelFailure.NotJson, SECRET],
  ["an answer with another shape", ModelFailure.WrongShape, { text: SECRET }],
  ["no answer in time", ModelFailure.Timeout, "", { silent: true }],
];
for (const [name, failure, answer, options] of refused) {
  test(`both calls refuse ${name}, and do not repeat it`, async (t) => {
    const { seen, models } = await fakeLiteLLM(t, answer, options);
    for (const call of [() => models.extract(extraction), () => models.judge(gate)]) {
      await assert.rejects(call, (error) => {
        assert(error instanceof ModelError);
        assert.equal(error.failure, failure);
        assert(!inspect(error, { depth: null, showHidden: true }).includes(SECRET));
        return true;
      });
    }
    assert.equal(seen.calls, 2, "one request for each call: the queue does the retries");
  });
}

test("extract refuses a cut answer, also when it is correct JSON", async (t) => {
  const { models } = await fakeLiteLLM(t, chat('{"actions":[]}', "length"));
  await assert.rejects(models.extract(extraction), { failure: ModelFailure.Incomplete });
});

test("extract refuses a result that is not JSON, and does not repeat it", async (t) => {
  const { models } = await fakeLiteLLM(t, chat(SECRET));
  await assert.rejects(models.extract(extraction), (error) => {
    assert(error instanceof ModelError);
    assert.equal(error.failure, ModelFailure.NotJson);
    return !inspect(error, { depth: null, showHidden: true }).includes(SECRET);
  });
});

test("extract refuses a result that does not match the schema", async (t) => {
  const { models } = await fakeLiteLLM(t, chat(JSON.stringify({ actions: SECRET })));
  await assert.rejects(models.extract(extraction), { failure: ModelFailure.WrongShape });
});

test("judge refuses a missing answer and a label that we did not give", async (t) => {
  for (const owner of [undefined, { ...lea, choice: "hugo" }, { ...lea, probabilities: { lea: 7, none: 0.2 } }]) {
    const { models } = await fakeLiteLLM(t, judged(owner as object));
    await assert.rejects(models.judge(gate), { failure: ModelFailure.WrongShape });
  }
});

test("a LiteLLM that is off gives a ModelError", async () => {
  const models = openModels({ url: "http://127.0.0.1:1", key: "test-key" });
  await assert.rejects(models.judge(gate), { failure: ModelFailure.Unavailable });
});

test("the cost comes from LiteLLM, and zero is not the same as not known", async (t) => {
  for (const [header, cost] of [["0.00045", 0.00045], ["0.0", 0], [undefined, null]] as const) {
    const options = header === undefined ? {} : { cost: header };
    const clairic = await fakeLiteLLM(t, chat('{"actions":[]}'), options);
    assert.equal((await clairic.models.extract(extraction)).tokens.cost, cost);
    const clef = await fakeLiteLLM(t, judged(lea), options);
    assert.equal((await clef.models.judge(gate)).tokens.cost, cost);
  }
});
