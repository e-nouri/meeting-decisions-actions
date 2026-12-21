import { useQuery } from "@tanstack/react-query";
import { ApiRoute, callApi } from "@/app/api";

export type User = { id: string; name: string; title: string; organization: string };

/** The users of all the organizations. */
export const useUsers = () =>
  useQuery({ queryKey: [ApiRoute.Users], queryFn: ({ signal }) => callApi<User[]>(ApiRoute.Users, { signal }) });
