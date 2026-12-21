export const ApiRoute = { Users: "/users" } as const;
export type ApiRoute = (typeof ApiRoute)[keyof typeof ApiRoute];

export class ApiError extends Error {
  override name = "ApiError";
  readonly status: number;

  constructor(status: number) {
    super(`The API answered ${status}`);
    this.status = status;
  }
}

export async function callApi<T>(route: ApiRoute, options?: { signal?: AbortSignal }): Promise<T> {
  const response = await fetch(`/api${route}`, { signal: options?.signal ?? null });
  if (!response.ok) throw new ApiError(response.status);
  return response.json();
}
