import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { type ApiPath, ApiRoute, callApi } from "@/app/api";
import type { GridState, Page } from "@/components/data-grid/grid-state";
import { readUserId } from "@/login/current-user-id";

export const ResultKind = { Decision: "decision", Action: "action" } as const;
export type ResultKind = (typeof ResultKind)[keyof typeof ResultKind];

export const ResultStatus = { Waiting: "waiting", Approved: "approved", Rejected: "rejected" } as const;
export type ResultStatus = (typeof ResultStatus)[keyof typeof ResultStatus];

export type Result = {
  id: string;
  kind: ResultKind;
  status: ResultStatus;
  text: string;
  /** The id is null when the owner is not a user, or is not clear. */
  owner: { id: string | null; name: string } | null;
  dueDate: string | null;
  done: boolean;
  confidence: number | null;
  edited: boolean;
  /** Null when the user cannot read the transcript. */
  quote: { text: string; position: number; startSeconds: number } | null;
  meeting: { id: string; title: string; startedAt: string };
};

function useResultPage(path: ApiPath, { query: { page, pageSize, search } }: GridState) {
  const query = { page, pageSize, search };
  return useQuery({
    queryKey: [readUserId(), path, query],
    queryFn: ({ signal }) => callApi<Page<Result>>(path, { query, signal }),
    placeholderData: keepPreviousData,
  });
}

/** The actions of the user, in all their meetings. */
export const useActions = (grid: GridState) => useResultPage(ApiRoute.Actions, grid);

/** The decisions of all the meetings of the user. */
export const useDecisions = (grid: GridState) => useResultPage(ApiRoute.Decisions, grid);
