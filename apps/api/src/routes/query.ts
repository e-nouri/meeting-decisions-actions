import type { FastifyRequest } from "fastify";
import type { z } from "zod";
import { invalidQuery } from "./errors.ts";

/** The part of the address after "?", checked. */
export function parseQuery<T>(schema: z.ZodType<T>, request: FastifyRequest): T {
  const result = schema.safeParse(request.query);
  if (!result.success) throw invalidQuery();
  return result.data;
}
