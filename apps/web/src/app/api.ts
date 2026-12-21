import { readUserId } from "@/login/current-user-id";

export const ApiRoute = {
  Users: "/users",
  Meetings: "/meetings",
  Actions: "/actions",
  Decisions: "/decisions",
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

type Options = { query?: Record<string, string | number>; signal?: AbortSignal };

/** Calls the API as the chosen user. */
export async function callApi<T>(path: ApiPath, { query = {}, signal }: Options = {}): Promise<T> {
  const parameters = new URLSearchParams(Object.entries(query).map(([name, value]) => [name, String(value)]));
  const userId = readUserId();
  const response = await fetch(`/api${path}?${parameters}`, {
    headers: userId ? { [USER_HEADER]: userId } : {},
    signal: signal ?? null,
  });
  if (!response.ok) throw new ApiError(response.status);
  return response.json();
}
