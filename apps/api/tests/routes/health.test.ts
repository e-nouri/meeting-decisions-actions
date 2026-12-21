import assert from "node:assert/strict";
import { test } from "node:test";
import { buildApp } from "../../src/app.ts";
import { openDatabase } from "../../src/database/client.ts";
import { ApiRoute } from "../../src/types/api.ts";

test("health answers ok, also without a database", async () => {
  const answer = await buildApp(openDatabase("")).inject(ApiRoute.Health);
  assert.equal(answer.statusCode, 200);
  assert.deepEqual(answer.json(), { status: "ok" });
});
