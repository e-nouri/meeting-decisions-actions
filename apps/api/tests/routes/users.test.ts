// It needs the real database with the exercise data:
//   podman compose exec api node --test tests/routes/users.test.ts
import assert from "node:assert/strict";
import { after, describe, test } from "node:test";
import { buildApp } from "../../src/app.ts";
import { forOrganization, openDatabase } from "../../src/database/client.ts";
import { ApiRoute } from "../../src/types/api.ts";
import { LoginUser } from "../../src/types/users.ts";

const url = process.env.DATABASE_URL;

describe("the users of the login", { skip: url ? false : "DATABASE_URL is not set" }, () => {
  const database = openDatabase(url ?? "", 1);
  after(() => database.$disconnect());

  test("GET /users gives each user of each organization, and only what the login shows", async () => {
    const answer = await buildApp(database).inject(ApiRoute.Users);
    assert.equal(answer.statusCode, 200);
    const users = LoginUser.array().parse(answer.json()); // strict: an email or a role is an error

    const expected: LoginUser[] = [];
    for (const organizationId of ["org-tilleul", "org-trois-rivieres"]) {
      const rows = await forOrganization(database, organizationId, (transaction) =>
        transaction.user.findMany({ include: { organization: true } }),
      );
      assert(rows.length > 0);
      for (const { id, name, title, organization } of rows) expected.push({ id, name, title, organization: organization.name });
    }
    const byId = (a: LoginUser, b: LoginUser) => a.id.localeCompare(b.id);
    assert.deepEqual(users.sort(byId), expected.sort(byId));
  });

  test("the users table stays closed after this call", async () => {
    await buildApp(database).inject(ApiRoute.Users);
    assert.equal(await database.user.count(), 0);
  });
});
