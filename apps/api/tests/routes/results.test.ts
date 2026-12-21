// The spec 6 of tests/PROTECTION.md, and what each person sees of a result. It needs the real database:
//   podman compose exec api node --test tests/routes/results.test.ts
import assert from "node:assert/strict";
import { after, describe, test } from "node:test";
import { buildApp } from "../../src/app.ts";
import { openDatabase } from "../../src/database/client.ts";
import { ResultStatus } from "../../src/generated/prisma/client.ts";
import { USER_HEADER } from "../../src/types/api.ts";
import type { Page } from "../../src/types/page.ts";
import type { ResultItem } from "../../src/types/results.ts";

const url = process.env.DATABASE_URL;
const camille = "u-101"; // received m-001, owns m-006
const hugo = "u-102"; // owns m-001
const ines = "u-103";

describe("who can see a result", { skip: url ? false : "DATABASE_URL is not set" }, () => {
  const database = openDatabase(url ?? "", 2);
  after(() => database.$disconnect());
  const get = (path: string, userId: string) =>
    buildApp(database).inject({ url: path, headers: { [USER_HEADER]: userId } });
  const list = async (path: string, userId: string) => (await get(path, userId)).json<Page<ResultItem>>().items;

  test("6. without access to a meeting, there is no access to its results", async () => {
    for (const path of ["results?kind=decision", "results?kind=action", "extraction"]) {
      assert.equal((await get(`/meetings/m-006/${path}`, hugo)).statusCode, 404); // the salary meeting
      assert.equal((await get(`/meetings/m-010/${path}`, ines)).statusCode, 404); // the other organization
    }
    const decisions = await list("/decisions?pageSize=100", hugo);
    assert(decisions.length > 0);
    assert(decisions.every(({ meeting }) => ["m-001", "m-002", "m-003", "m-004"].includes(meeting.id)));
  });

  test("a person who received a meeting sees no quote and nothing that waits for approval", async () => {
    const path = "/meetings/m-001/results?kind=decision";
    const [full, shared] = [await list(path, hugo), await list(path, camille)];
    assert(full.every(({ quote }) => quote !== null));
    assert(full.some(({ status }) => status === ResultStatus.waiting));
    assert(shared.length > 0);
    assert(shared.every(({ quote, status }) => quote === null && status === ResultStatus.approved));
    assert((await list("/decisions?search=semaine", camille)).every(({ quote }) => quote === null));
  });

  test("the actions are those of the user, the oldest due date first", async () => {
    const actions = await list("/actions?pageSize=100", hugo);
    assert(actions.length > 0);
    assert(actions.every(({ owner, status }) => owner?.id === hugo && status === ResultStatus.approved));
    const dates = actions.filter(({ done }) => !done).map(({ dueDate }) => dueDate ?? "9999");
    assert.deepEqual(dates, dates.toSorted());
  });
});
