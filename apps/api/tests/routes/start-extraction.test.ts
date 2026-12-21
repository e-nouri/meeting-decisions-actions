// Who can start an extraction, and when. It needs the real database:
//   podman compose exec api node --test tests/routes/start-extraction.test.ts
import assert from "node:assert/strict";
import { after, before, beforeEach, describe, test } from "node:test";
import { buildApp } from "../../src/app.ts";
import { forOrganization, openDatabase } from "../../src/database/client.ts";
import { ExtractionStatus, type Prisma } from "../../src/generated/prisma/client.ts";
import { USER_HEADER } from "../../src/types/api.ts";
import type { ExtractJob } from "../../src/types/queue.ts";
import type { ExtractionState } from "../../src/types/results.ts";

const url = process.env.DATABASE_URL;
const organizationId = "org-trois-rivieres";
const meetingId = "m-009";
const owner = "u-204";
const receiver = "u-207";

describe("who can start an extraction", { skip: url ? false : "DATABASE_URL is not set" }, () => {
  const database = openDatabase(url ?? "", 2);
  const inOrganization = <T>(run: (transaction: Prisma.TransactionClient) => Promise<T>) =>
    forOrganization(database, organizationId, run);
  const setState = (data: Prisma.ExtractionUpdateInput) =>
    inOrganization((transaction) => transaction.extraction.update({ where: { meetingId }, data }));
  // The jobs stay here, so the real worker does not take them.
  const jobs: ExtractJob[] = [];
  const keepJob = async (_: unknown, job: ExtractJob) => jobs.push(job);
  beforeEach(() => jobs.splice(0));
  const start = (userId: string) =>
    buildApp(database, keepJob).inject({
      method: "POST",
      url: `/meetings/${meetingId}/extraction`,
      headers: { [USER_HEADER]: userId },
    });

  let first: Prisma.ExtractionUpdateInput;
  before(async () => {
    const { status, model, failure, inputTokens, outputTokens } = await inOrganization((transaction) =>
      transaction.extraction.findUniqueOrThrow({ where: { meetingId } }),
    );
    first = { status, model, failure, inputTokens, outputTokens };
  });
  after(async () => {
    await setState(first);
    await database.$disconnect();
  });

  test("the owner starts a failed extraction again", async () => {
    await setState({ status: ExtractionStatus.failed, failure: "test" });
    const answer = await start(owner);
    assert.equal(answer.statusCode, 202);
    const { extraction } = answer.json<{ extraction: ExtractionState }>();
    assert.deepEqual([extraction.status, extraction.failure], [ExtractionStatus.queued, null]);
    assert.deepEqual(jobs, [{ organizationId, meetingId }]);
  });

  test("a finished or active extraction does not start again", async () => {
    for (const status of [ExtractionStatus.done, ExtractionStatus.running]) {
      await setState({ status });
      assert.equal((await start(owner)).json<{ extraction: ExtractionState }>().extraction.status, status);
    }
    assert.deepEqual(jobs, []);
  });

  test("a blocked extraction does not start again, and the answer says it", async () => {
    await setState({ status: ExtractionStatus.blocked, failure: "test" });
    const answer = await start(owner);
    const { extraction } = answer.json<{ extraction: ExtractionState }>();
    assert.deepEqual([answer.statusCode, extraction.status, extraction.failure], [409, ExtractionStatus.blocked, "test"]);
    assert.deepEqual(jobs, []);
  });

  test("several clicks at the same time give one job", async () => {
    await setState({ status: ExtractionStatus.failed });
    await Promise.all([start(owner), start(owner), start(owner)]);
    assert.equal(jobs.length, 1);
  });

  test("a person who only received the meeting, or cannot open it, cannot start it", async () => {
    for (const userId of [receiver, "u-101"]) assert.equal((await start(userId)).statusCode, 404);
    assert.deepEqual(jobs, []);
  });
});
