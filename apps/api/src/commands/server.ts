import { buildApp } from "../app.ts";
import { openDatabase } from "../database/client.ts";
import { requireEnv } from "../config/env.ts";
import { openQueue, sendTo } from "../queue/client.ts";

const url = requireEnv("DATABASE_URL");
const queue = openQueue(url);
await queue.start();
const app = buildApp(openDatabase(url), sendTo(queue));
await app.listen({ host: "0.0.0.0", port: Number(process.env.PORT ?? 3001) });
