import { QueryClient } from "@tanstack/react-query";
import { ApiError } from "@/app/api";

/** Keeps what the pages read from the API. A refusal, such as "Not found", stays the same: do not try again. */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: (failures, error) => failures < 3 && !(error instanceof ApiError && error.status < 500) },
  },
});
