import type { FastifyInstance } from "fastify";
import { ApiRoute } from "../types/api.ts";

export function healthRoutes(app: FastifyInstance) {
  app.get(ApiRoute.Health, async () => ({ status: "ok" }));
}
