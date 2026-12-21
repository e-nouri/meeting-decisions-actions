import assert from "node:assert/strict";
import { test } from "node:test";
import { buildApp } from "./app.ts";

test("health answers ok", async () => {
  const answer = await buildApp().inject("/health");
  assert.equal(answer.statusCode, 200);
  assert.deepEqual(answer.json(), { status: "ok" });
});
