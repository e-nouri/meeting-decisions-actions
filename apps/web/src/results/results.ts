import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type ApiPath, ApiRoute, callApi } from "@/app/api";
import type { GridState, Page } from "@/components/data-grid/grid-state";
import { readUserId } from "@/login/current-user-id";
import { meetingPath } from "@/meetings/meetings";

export const ResultKind = { Decision: "decision", Action: "action" } as const;
export type ResultKind = (typeof ResultKind)[keyof typeof ResultKind];

export const ResultStatus = { Waiting: "waiting", Approved: "approved", Rejected: "rejected" } as const;
export type ResultStatus = (typeof ResultStatus)[keyof typeof ResultStatus];

export const ResultOrigin = { Extraction: "extraction", Person: "person" } as const;
export type ResultOrigin = (typeof ResultOrigin)[keyof typeof ResultOrigin];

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
  /** A person approved it or changed it. */
  edited: boolean;
  /** A person added it: the extraction did not find it. */
  origin: ResultOrigin;
  canEdit: boolean;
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

export const ExtractionStatus = {
  Queued: "queued",
  Running: "running",
  Done: "done",
  Failed: "failed",
  /** The user cannot start it again. */
  Blocked: "blocked",
} as const;
export type ExtractionStatus = (typeof ExtractionStatus)[keyof typeof ExtractionStatus];

export type Extraction = {
  status: ExtractionStatus;
  model: string | null;
  inputTokens: number;
  outputTokens: number;
  /** In US dollars. Null if it is not known. */
  cost: number | null;
  /** A long meeting has several parts. The total is 0 until the worker starts. */
  parts: { done: number; total: number };
  /** A short reason, when it failed or when it is blocked. */
  failure: string | null;
  updatedAt: string;
};

export const isActive = (extraction: Extraction | null | undefined) =>
  extraction?.status === ExtractionStatus.Queued || extraction?.status === ExtractionStatus.Running;

/** The state of the extraction. The page asks again every two seconds until it ends. */
export function useExtraction(meetingId: string) {
  const path = `${meetingPath(meetingId)}/extraction` as const;
  return useQuery({
    queryKey: [readUserId(), path],
    queryFn: ({ signal }) => callApi<{ extraction: Extraction | null }>(path, { signal }),
    refetchInterval: ({ state }) => (isActive(state.data?.extraction) ? 2_000 : false),
  });
}

/** Asks for an extraction, then reads its state again: the page starts to follow it. */
export function useStartExtraction(meetingId: string) {
  const client = useQueryClient();
  const path = `${meetingPath(meetingId)}/extraction` as const;
  return useMutation({
    mutationFn: () => callApi<void>(path, { method: "POST" }),
    onSuccess: () => client.invalidateQueries({ queryKey: [readUserId(), path] }),
  });
}

/** The results of one meeting. The date of the extraction is in the key, so a new extraction loads them again. */
export function useMeetingResults(meetingId: string, kind: ResultKind, extractedAt: string, grid: GridState) {
  const path = `${meetingPath(meetingId)}/results` as const;
  const query = { kind, page: grid.query.page, pageSize: grid.query.pageSize };
  return useQuery({
    queryKey: [readUserId(), path, query, extractedAt],
    queryFn: ({ signal }) => callApi<Page<Result>>(path, { query, signal }),
    placeholderData: keepPreviousData,
  });
}
