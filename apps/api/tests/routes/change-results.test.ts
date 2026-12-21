// Who can correct a result, and what a correction does. It needs the real database:
//   podman compose exec api node --test tests/routes/change-results.test.ts
import assert from "node:assert/strict";
import { after, describe, test } from "node:test";
import { buildApp } from "../../src/app.ts";
import { forOrganization, openDatabase } from "../../src/database/client.ts";
import { ResultStatus } from "../../src/generated/prisma/client.ts";
import { USER_HEADER } from "../../src/types/api.ts";
import type { Page } from "../../src/types/page.ts";
import type { ResultItem } from "../../src/types/results.ts";

const url = process.env.DATABASE_URL;
const camille = "u-101"; // received m-001
const ines = "u-103"; // attended m-001
const sophie = "u-105"; // cannot open m-001
const results = "/meetings/m-001/results";

describe("who can correct a result", { skip: url ? false : "DATABASE_URL is not set" }, () => {
  const database = openDatabase(url ?? "", 2);
  const added: string[] = [];
  after(async () => {
    await forOrganization(database, "org-tilleul", (transaction) =>
      transaction.result.deleteMany({ where: { id: { in: added } } }),
    );
    await database.$disconnect();
  });

  const send = (method: "POST" | "PATCH", path: string, userId: string, payload: object) =>
    buildApp(database).inject({ method, url: path, headers: { [USER_HEADER]: userId }, payload });
  async function add() {
    const answer = await send("POST", results, ines, { kind: "action", text: "Test", ownerId: ines });
    assert.equal(answer.statusCode, 201);
    const result = answer.json<ResultItem>();
    added.push(result.id);
    return result;
  }

  test("a participant adds, corrects, finishes and removes a result", async () => {
    const { id } = await add();
    const changed = await send("PATCH", `/results/${id}`, ines, { text: "New", dueDate: "2026-12-24", done: true });
    const { text, dueDate, done, edited, owner } = changed.json<ResultItem>();
    assert.deepEqual({ text, dueDate, done, edited }, { text: "New", dueDate: "2026-12-24", done: true, edited: true });
    assert.equal(owner?.id, ines);

    assert.equal((await send("PATCH", `/results/${id}`, ines, { status: ResultStatus.rejected })).statusCode, 200);
    const list = await buildApp(database).inject({
      url: `${results}?kind=action&pageSize=100`,
      headers: { [USER_HEADER]: ines },
    });
    assert(list.json<Page<ResultItem>>().items.every((result) => result.id !== id));
  });

  test("a person who only received the meeting, or cannot open it, changes nothing", async () => {
    const { id } = await add();
    for (const userId of [camille, sophie, "u-201"]) {
      assert.equal((await send("PATCH", `/results/${id}`, userId, { text: "No" })).statusCode, 404);
      assert.equal((await send("POST", results, userId, { kind: "decision", text: "No" })).statusCode, 404);
    }
  });

  test("the new owner must have taken part in the meeting", async () => {
    const { id } = await add();
    for (const ownerId of [sophie, "u-201"]) {
      assert.equal((await send("PATCH", `/results/${id}`, ines, { ownerId })).statusCode, 404);
    }
  });

  test("an unknown field or an empty text is refused", async () => {
    const { id } = await add();
    for (const change of [{ origin: "person" }, { text: " " }, { dueDate: "tomorrow" }]) {
      assert.equal((await send("PATCH", `/results/${id}`, ines, change)).statusCode, 400);
    }
  });
});
