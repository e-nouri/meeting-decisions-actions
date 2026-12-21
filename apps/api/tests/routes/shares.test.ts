// Who can share a meeting, and with whom. It needs the real database:
//   podman compose exec api node --test tests/routes/shares.test.ts
import assert from "node:assert/strict";
import { after, describe, test } from "node:test";
import { buildApp } from "../../src/app.ts";
import { openDatabase } from "../../src/database/client.ts";
import { USER_HEADER } from "../../src/types/api.ts";
import type { Colleague } from "../../src/types/meetings.ts";

const url = process.env.DATABASE_URL;
const hugo = "u-102"; // owns m-001
const ines = "u-103"; // attended m-001
const sophie = "u-105"; // cannot open m-001
const shares = "/meetings/m-001/shares";

describe("who can share a meeting", { skip: url ? false : "DATABASE_URL is not set" }, () => {
  const database = openDatabase(url ?? "", 2);
  const send = (method: "GET" | "PUT" | "DELETE", path: string, userId: string) =>
    buildApp(database).inject({ method, url: path, headers: { [USER_HEADER]: userId } });
  after(async () => {
    await send("DELETE", `${shares}/${sophie}`, hugo);
    await database.$disconnect();
  });

  test("the owner shares the meeting, then stops the share", async () => {
    assert.equal((await send("PUT", `${shares}/${sophie}`, hugo)).statusCode, 204);
    assert.equal((await send("PUT", `${shares}/${sophie}`, hugo)).statusCode, 204); // a second click changes nothing
    assert.equal((await send("GET", "/meetings/m-001", sophie)).statusCode, 200);
    assert.equal((await send("GET", "/meetings/m-001/transcript", sophie)).statusCode, 404);

    const colleagues = (await send("GET", shares, hugo)).json<Colleague[]>();
    assert.equal(colleagues.find(({ id }) => id === sophie)?.shared, true);
    assert(colleagues.every(({ id }) => id.startsWith("u-1") && ![hugo, ines].includes(id)));

    assert.equal((await send("DELETE", `${shares}/${sophie}`, hugo)).statusCode, 204);
    assert.equal((await send("GET", "/meetings/m-001", sophie)).statusCode, 404);
  });

  test("a participant cannot share, and nobody shares with the other organization", async () => {
    assert.equal((await send("PUT", `${shares}/${sophie}`, ines)).statusCode, 404);
    assert.equal((await send("GET", shares, ines)).statusCode, 404);
    assert.equal((await send("PUT", `${shares}/u-201`, hugo)).statusCode, 404);
  });
});
