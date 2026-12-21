import { buildApp } from "./app.ts";

await buildApp().listen({ host: "0.0.0.0", port: Number(process.env.PORT ?? 3001) });
