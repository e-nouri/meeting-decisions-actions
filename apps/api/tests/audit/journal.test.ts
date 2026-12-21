// The application adds events to the journal and can do nothing else. It needs the real database:
//   podman compose exec api node --test tests/audit/journal.test.ts
import assert from "node:assert/strict";
import { after, describe, test } from "node:test";
import { record } from "../../src/audit/journal.ts";
import { forOrganization, openDatabase } from "../../src/database/client.ts";
import { AuditAction } from "../../src/generated/prisma/client.ts";

const url = process.env.DATABASE_URL;
const hugo = { id: "u-102", organizationId: "org-tilleul" };

describe("the audit journal", { skip: url ? false : "DATABASE_URL is not set" }, () => {
  const database = openDatabase(url ?? "", 1);
  after(() => database.$disconnect());

  test("the application adds an event, but cannot read, change or delete one", async () => {
    await forOrganization(database, hugo.organizationId, (transaction) =>
      record(transaction, hugo, AuditAction.opened, { meetingId: "m-001" }),
    );
    for (const query of [
      "SELECT * FROM audit_events",
      "UPDATE audit_events SET user_id = 'u-101'",
      "DELETE FROM audit_events",
    ]) {
      await assert.rejects(database.$executeRawUnsafe(query), /permission denied/);
    }
  });

  test("the application cannot add an event for another organization", async () => {
    const other = { id: "u-201", organizationId: "org-trois-rivieres" };
    await assert.rejects(
      forOrganization(database, hugo.organizationId, (transaction) =>
        record(transaction, other, AuditAction.opened, { meetingId: "m-007" }),
      ),
      /row-level security/,
    );
  });
});
