import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ApiRoute, callApi } from "@/app/api";
import type { GridState, Page } from "@/components/data-grid/grid-state";
import { readUserId } from "@/login/current-user-id";

/** Why the user can open the meeting. The API decides it. */
export const MeetingAccess = { Owner: "owner", Participant: "participant", Shared: "shared" } as const;
export type MeetingAccess = (typeof MeetingAccess)[keyof typeof MeetingAccess];

/** The columns that the API can sort. */
export const MeetingSort = { Title: "title", StartedAt: "startedAt", Duration: "durationMinutes" } as const;

export type Meeting = {
  id: string;
  title: string;
  startedAt: string;
  durationMinutes: number;
  owner: string;
  access: MeetingAccess;
};

export type MeetingDetails = Meeting & {
  ownerId: string;
  languages: string[];
  participants: { id: string; name: string; title: string }[];
  externalParticipants: { name: string; company: string; title: string }[];
};

export const meetingPath = (id: string) => `${ApiRoute.Meetings}/${encodeURIComponent(id)}` as const;

/** One page of meetings. The user is in the key, so a user never sees what the browser kept for another one. */
export const useMeetings = ({ query }: GridState) =>
  useQuery({
    queryKey: [readUserId(), ApiRoute.Meetings, query],
    queryFn: ({ signal }) => callApi<Page<Meeting>>(ApiRoute.Meetings, { query, signal }),
    placeholderData: keepPreviousData,
  });

export const useMeeting = (id: string) =>
  useQuery({
    queryKey: [readUserId(), meetingPath(id)],
    queryFn: ({ signal }) => callApi<MeetingDetails>(meetingPath(id), { signal }),
  });

export type TranscriptTurn = {
  position: number;
  speaker: string;
  startSeconds: number;
  endSeconds: number;
  text: string;
};

/** One page of the transcript. The API refuses it to a person who only received the meeting. */
export function useTranscript(meetingId: string, { query: { page, pageSize } }: GridState) {
  const path = `${meetingPath(meetingId)}/transcript` as const;
  return useQuery({
    queryKey: [readUserId(), path, page, pageSize],
    queryFn: ({ signal }) => callApi<Page<TranscriptTurn>>(path, { query: { page, pageSize }, signal }),
    placeholderData: keepPreviousData,
  });
}
