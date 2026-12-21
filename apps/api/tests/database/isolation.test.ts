// The specs 3, 4 and 5 of tests/PROTECTION.md. They need the real database with the exercise data:
//   podman compose exec worker node --test tests/database/isolation.test.ts
import assert from "node:assert/strict";
import { after, describe, test } from "node:test";
import { forOrganization, openDatabase } from "../../src/database/client.ts";

const url = process.env.DATABASE_URL;

describe("isolation of the organizations", { skip: url ? false : "DATABASE_URL is not set" }, () => {
  // One connection only: each query must then use the connection of the query before it.
  const database = openDatabase(url ?? "", 1);
  after(() => database.$disconnect());

  test("3. a query without a filter returns only the rows of the current organization", async () => {
    for (const [organizationId, expected] of [["org-tilleul", 6], ["org-trois-rivieres", 6]] as const) {
      const rows = await forOrganization(database, organizationId, async (transaction) => ({
        organizations: await transaction.organization.findMany(),
        users: await transaction.user.findMany(),
        meetings: await transaction.meeting.findMany(),
        participants: await transaction.meetingParticipant.findMany(),
        shares: await transaction.meetingShare.findMany(),
        turns: await transaction.turn.findMany({ distinct: ["meetingId"] }),
      }));
      assert.deepEqual(rows.organizations.map((row) => row.id), [organizationId]);
      assert.equal(rows.meetings.length, expected);
      for (const row of [...rows.users, ...rows.meetings, ...rows.participants, ...rows.shares, ...rows.turns]) {
        assert.equal(row.organizationId, organizationId);
      }
    }
  });

  test("4. without an organization, the database returns nothing", async () => {
    assert.equal(await database.organization.count(), 0);
    assert.equal(await database.user.count(), 0);
    assert.equal(await database.meeting.count(), 0);
    assert.equal(await database.turn.count(), 0);
  });

  test("5. a connection does not keep the organization of the query before", async () => {
    const connection = () => database.$queryRaw<{ pid: number }[]>`SELECT pg_backend_pid() AS pid`;
    const before = await connection();
    assert.equal(await forOrganization(database, "org-tilleul", (transaction) => transaction.meeting.count()), 6);
    assert.equal(await database.meeting.count(), 0);
    const found = await forOrganization(database, "org-trois-rivieres", (transaction) =>
      transaction.meeting.findUnique({ where: { id: "m-005" } }),
    );
    assert.equal(found, null);
    assert.deepEqual(await connection(), before, "the test must use the same connection each time");
  });
});
