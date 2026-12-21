import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { type TestContext, test } from "node:test";
import { z } from "zod";
import { ModelError, openModels } from "./models.ts";

const SECRET = "Le salaire proposé est de 52 000 euros";
const schema = z.object({ actions: z.array(z.string()) });
const extraction = { instructions: "Find the actions.", text: SECRET, schema };
const gate = {
  state: SECRET,
  questions: {
    committed: { type: "noul", instructions: "Does a person accept to do this?" },
    owner: { type: "choice", instructions: "Who does it?", criteria: { lea: "Léa", none: "not clear" } },
  },
} as const;

/** A LiteLLM that gives one fixed answer and keeps the last request. No model runs. */
async function fakeLiteLLM(t: TestContext, answer: unknown, options: { status?: number; silent?: boolean } = {}) {
  const seen: { path?: string; key?: string; body?: any } = {};
  const server = createServer(async (request, response) => {
    let body = "";
    for await (const chunk of request) body += chunk;
    Object.assign(seen, { path: request.url, key: request.headers.authorization, body: JSON.parse(body) });
    if (options.silent) return;
    response.writeHead(options.status ?? 200).end(typeof answer === "string" ? answer : JSON.stringify(answer));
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
const lea = { type: "choice", choice: "lea", confidence: 0.8, probabilities: { lea: 0.8, none: 0.2 } };

test("extract sends the schema to the extract model and gives the value and the tokens", async (t) => {
  const { seen, models } = await fakeLiteLLM(t, chat('{"actions":["Call Paul"]}'));
  assert.deepEqual(await models.extract(extraction), {
    value: { actions: ["Call Paul"] },
    tokens: { input: 100, output: 20 },
  });
  assert.equal(seen.path, "/v1/chat/completions");
  assert.equal(seen.key, "Bearer test-key");
  assert.equal(seen.body.model, "extract");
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
  assert.equal(answers.committed.noul, 0.9);
  assert.equal(answers.owner.choice, "lea");
  assert.deepEqual(tokens, { input: 50, output: 2 });
  assert.equal(seen.path, "/v1/systemone");
  assert.deepEqual(seen.body, { model: "judge", ...gate });
});

const refused: [string, unknown, { status?: number; silent?: boolean }?][] = [
  ["an error status that repeats the transcript", { error: SECRET }, { status: 400 }],
  ["an answer that is not JSON", SECRET],
  ["an answer with another shape", { text: SECRET }],
  ["no answer in time", "", { silent: true }],
];
for (const [name, answer, options] of refused) {
  test(`both calls refuse ${name}, and do not repeat it`, async (t) => {
    const { models } = await fakeLiteLLM(t, answer, options);
    for (const call of [() => models.extract(extraction), () => models.judge(gate)]) {
      await assert.rejects(call, (error) => error instanceof ModelError && !`${error.stack}`.includes(SECRET));
    }
  });
}

test("extract refuses a cut answer, also when it is correct JSON", async (t) => {
  const { models } = await fakeLiteLLM(t, chat('{"actions":[]}', "length"));
  await assert.rejects(models.extract(extraction), /not complete/);
});

test("extract refuses a result that does not match the schema", async (t) => {
  const { models } = await fakeLiteLLM(t, chat(JSON.stringify({ actions: SECRET })));
  await assert.rejects(models.extract(extraction), /does not match the schema$/);
});

test("judge refuses a missing answer and a label that we did not give", async (t) => {
  for (const owner of [undefined, { ...lea, choice: "hugo" }, { ...lea, confidence: 7 }]) {
    const { models } = await fakeLiteLLM(t, judged(owner as object));
    await assert.rejects(models.judge(gate), /does not match the schema$/);
  }
});

test("a LiteLLM that is off gives a ModelError", async () => {
  const models = openModels({ url: "http://127.0.0.1:1", key: "test-key" });
  await assert.rejects(models.judge(gate), new ModelError("/v1/systemone: LiteLLM is not available"));
});
