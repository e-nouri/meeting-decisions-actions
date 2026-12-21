import type { FastifyInstance } from "fastify";

/** An answer that is not a success. The message goes to the browser. */
export class HttpError extends Error {
  readonly statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

/** The same answer for a meeting that does not exist and for one that the user cannot open. */
export const notFound = () => new HttpError(404, "Not found");
export const invalidQuery = () => new HttpError(400, "Invalid query");
export const invalidBody = () => new HttpError(400, "Invalid body");
export const unknownUser = () => new HttpError(401, "Unknown user");

/** Each other error can contain data, so the browser and the logs get only its name. */
export function hideInternalErrors(app: FastifyInstance) {
  app.setErrorHandler((error, request, reply) => {
    if (error instanceof HttpError) return reply.code(error.statusCode).send({ message: error.message });
    console.error(`${request.method} ${request.routeOptions.url}: ${error instanceof Error ? error.name : "error"}`);
    return reply.code(500).send({ message: "Internal error" });
  });
}
