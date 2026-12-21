import type { FastifyRequest } from "fastify";
import type { z } from "zod";
import { invalidBody, invalidQuery } from "./errors.ts";

/** The part of the address after "?", checked. */
export function parseQuery<T>(schema: z.ZodType<T>, request: FastifyRequest): T {
  const result = schema.safeParse(request.query);
  if (!result.success) throw invalidQuery();
  return result.data;
}

/** The JSON that the browser sends, checked. */
export function parseBody<T>(schema: z.ZodType<T>, request: FastifyRequest): T {
  const result = schema.safeParse(request.body);
  if (!result.success) throw invalidBody();
  return result.data;
}
