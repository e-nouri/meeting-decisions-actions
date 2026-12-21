// The specs 1 and 2 of tests/PROTECTION.md, and the access rule. They need the real database:
//   podman compose exec api node --test tests/routes/meetings.test.ts
import assert from "node:assert/strict";
import { after, describe, test } from "node:test";
import { buildApp } from "../../src/app.ts";
import { openDatabase } from "../../src/database/client.ts";
import { USER_HEADER } from "../../src/types/api.ts";
import { MeetingAccess, type MeetingSummary, type TranscriptTurn } from "../../src/types/meetings.ts";
import type { Page } from "../../src/types/page.ts";

const url = process.env.DATABASE_URL;
const camille = "u-101"; // admin of Cabinet Tilleul
const hugo = "u-102";
const ines = "u-103";
const sophie = "u-105";

describe("who can open a meeting", { skip: url ? false : "DATABASE_URL is not set" }, () => {
  const database = openDatabase(url ?? "", 2);
  after(() => database.$disconnect());
  const get = (path: string, userId?: string) =>
    buildApp(database).inject({ url: path, headers: userId ? { [USER_HEADER]: userId } : {} });

  /** The answer must be the same as for a meeting that does not exist. */
  async function assertNotFound(path: string, userId: string) {
    const [answer, missing] = await Promise.all([get(path, userId), get("/meetings/m-999", userId)]);
    assert.equal(answer.statusCode, 404);
    assert.equal(answer.body, missing.body);
  }

  test("1. Inès cannot open m-010 of the other organization, also when it is shared with her", async () => {
    await assertNotFound("/meetings/m-010", ines);
    await assertNotFound("/meetings/m-010/transcript", ines);
  });

  test("2. Hugo and the admin cannot open m-005, the HR interview of a colleague", async () => {
    for (const user of [hugo, camille]) {
      await assertNotFound("/meetings/m-005", user);
      await assertNotFound("/meetings/m-005/transcript", user);
    }
    assert.equal((await get("/meetings/m-005/transcript", sophie)).statusCode, 200);
  });

  test("the list has only the meetings of the user, with the reason", async () => {
    const list = async (userId: string) =>
      Object.fromEntries((await get("/meetings", userId)).json<Page<MeetingSummary>>().items.map(({ id, access }) => [id, access]));
    const { Owner, Participant, Shared } = MeetingAccess;
    assert.deepEqual(await list(ines), { "m-001": Participant, "m-002": Participant, "m-003": Participant, "m-004": Participant });
    assert.deepEqual(await list(camille), { "m-001": Shared, "m-002": Shared, "m-003": Shared, "m-004": Shared, "m-006": Owner });
  });

  test("the list gives one page at a time, sorted, and the search counts only what the user can open", async () => {
    const list = async (query: string) => (await get(`/meetings?${query}`, camille)).json<Page<MeetingSummary>>();
    const pages = await Promise.all([1, 2, 3].map((page) => list(`pageSize=2&sort=title&direction=asc&page=${page}`)));
    assert.deepEqual(pages.map(({ items, total }) => [items.length, total]), [[2, 5], [2, 5], [1, 5]]);
    assert.equal(new Set(pages.flatMap(({ items }) => items.map(({ id }) => id))).size, 5);
    assert.equal((await list("search=hugo%20lemaire")).total, 4);
    assert.equal((await get("/meetings?pageSize=1000", camille)).statusCode, 400);
    assert.equal((await get("/meetings?sort=ownerId", camille)).statusCode, 400);
  });

  test("a person who received the meeting opens it, but not the transcript", async () => {
    assert.equal((await get("/meetings/m-001", camille)).statusCode, 200);
    await assertNotFound("/meetings/m-001/transcript", camille);
  });

  test("the transcript comes page by page, in order", async () => {
    const page = (await get("/meetings/m-004/transcript?page=3&pageSize=50", hugo)).json<Page<TranscriptTurn>>();
    assert.equal(page.total, 1142);
    assert.deepEqual(page.items.map(({ position }) => position), Array.from({ length: 50 }, (_, index) => 100 + index));
  });

  test("without a known user, there is no answer", async () => {
    assert.equal((await get("/meetings")).statusCode, 401);
    assert.equal((await get("/meetings", "u-999")).statusCode, 401);
  });
});
