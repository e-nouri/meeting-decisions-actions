import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { callApi } from "@/app/api";
import { readUserId } from "@/login/current-user-id";
import { meetingPath } from "@/meetings/meetings";

export type Colleague = { id: string; name: string; title: string; shared: boolean };

const sharesPath = (meetingId: string) => `${meetingPath(meetingId)}/shares` as const;
const sharesKey = (meetingId: string) => [readUserId(), sharesPath(meetingId)];

/** The colleagues who can receive the meeting. The API gives them to the owner only. */
export const useColleagues = (meetingId: string) =>
  useQuery({
    queryKey: sharesKey(meetingId),
    queryFn: ({ signal }) => callApi<Colleague[]>(sharesPath(meetingId), { signal }),
  });

/** Starts or stops a share. */
export function useSetShare(meetingId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, shared }: { id: string; shared: boolean }) =>
      callApi<void>(`${sharesPath(meetingId)}/${encodeURIComponent(id)}`, { method: shared ? "PUT" : "DELETE" }),
    onSuccess: () => client.invalidateQueries({ queryKey: sharesKey(meetingId) }),
  });
}
