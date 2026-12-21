import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ApiRoute, callApi } from "@/app/api";
import { readUserId } from "@/login/current-user-id";
import { meetingPath } from "@/meetings/meetings";
import type { Result, ResultKind, ResultStatus } from "@/results/results";

type Content = { text: string; ownerId: string | null; dueDate: string | null };
export type NewResult = Content & { kind: ResultKind };
export type ResultChange = Partial<Content & { done: boolean; status: ResultStatus }>;

/** A change can move a result in all the lists, so the pages read them again. */
function useReadAgain() {
  const client = useQueryClient();
  return () => client.invalidateQueries({ queryKey: [readUserId()] });
}

export const useAddResult = (meetingId: string) =>
  useMutation({
    mutationFn: (body: NewResult) =>
      callApi<Result>(`${meetingPath(meetingId)}/results`, { method: "POST", body }),
    onSuccess: useReadAgain(),
  });

export const useChangeResult = (resultId: string) =>
  useMutation({
    mutationFn: (body: ResultChange) => callApi<Result>(`${ApiRoute.Results}/${resultId}`, { method: "PATCH", body }),
    onSuccess: useReadAgain(),
  });
