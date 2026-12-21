import { buildApp } from "../app.ts";
import { openDatabase } from "../database/client.ts";
import { requireEnv } from "../config/env.ts";

const app = buildApp(openDatabase(requireEnv("DATABASE_URL")));
await app.listen({ host: "0.0.0.0", port: Number(process.env.PORT ?? 3001) });
