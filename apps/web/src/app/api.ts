import { readUserId } from "@/login/current-user-id";

export const ApiRoute = {
  Users: "/users",
  Meetings: "/meetings",
  Actions: "/actions",
  Decisions: "/decisions",
  Results: "/results",
} as const;
export type ApiRoute = (typeof ApiRoute)[keyof typeof ApiRoute];

/** A route, or one item below it. */
export type ApiPath = ApiRoute | `${ApiRoute}/${string}`;

const USER_HEADER = "x-user-id";

export class ApiError extends Error {
  override name = "ApiError";
  readonly status: number;

  constructor(status: number) {
    super(`The API answered ${status}`);
    this.status = status;
  }
}

type Options = {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  query?: Record<string, string | number>;
  body?: object;
  signal?: AbortSignal;
};

/** Calls the API as the chosen user. */
export async function callApi<T>(path: ApiPath, options: Options = {}): Promise<T> {
  const { method = "GET", query = {}, body, signal } = options;
  const parameters = new URLSearchParams(Object.entries(query).map(([name, value]) => [name, String(value)]));
  const userId = readUserId();
  const response = await fetch(`/api${path}?${parameters}`, {
    method,
    headers: {
      ...(userId && { [USER_HEADER]: userId }),
      ...(body && { "content-type": "application/json" }),
    },
    body: body ? JSON.stringify(body) : null,
    signal: signal ?? null,
  });
  if (!response.ok) throw new ApiError(response.status);
  // Some answers have no content, for example when a share stops.
  const text = await response.text();
  return text ? JSON.parse(text) : (undefined as T);
}
