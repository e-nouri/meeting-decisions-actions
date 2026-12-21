import { createColumnHelper } from "@tanstack/react-table";
import { DataGrid, type GridFeatures } from "@/components/data-grid/data-grid";
import { useGridState } from "@/components/data-grid/grid-state";
import { useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatTime } from "@/meetings/format";
import { type Meeting, MeetingAccess, type TranscriptTurn, useTranscript } from "@/meetings/meetings";

const PAGE_SIZE = 50;
const showInTheMiddle = (element: HTMLElement | null) => element?.scrollIntoView({ block: "center" });

const column = createColumnHelper<GridFeatures, TranscriptTurn>();
const getColumns = (target: number | undefined) =>
  column.columns([
  column.accessor("startSeconds", {
    header: "Time",
    enableSorting: false,
    cell: ({ getValue }) => <span className="text-muted-foreground tabular-nums">{formatTime(getValue())}</span>,
  }),
  column.accessor("speaker", {
    header: "Speaker",
    enableSorting: false,
    cell: ({ getValue }) => <span className="font-medium">{getValue()}</span>,
  }),
  column.accessor("text", {
    header: "Text",
    enableSorting: false,
    cell: ({ row, getValue }) =>
      row.original.position === target ? (
        <mark ref={showInTheMiddle} className="block rounded-sm bg-warning/40 p-1 whitespace-normal text-foreground">
          {getValue()}
        </mark>
      ) : (
        <p className="whitespace-normal">{getValue()}</p>
      ),
  }),
]);

type TranscriptProps = {
  meeting: Meeting;
  /** The turn to show first, after a click on a quote. */
  target?: number | undefined;
};

export function Transcript({ meeting, target }: TranscriptProps) {
  const isShared = meeting.access === MeetingAccess.Shared;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Transcript</CardTitle>
        {isShared && <CardDescription>Only the owner and the participants can read it.</CardDescription>}
      </CardHeader>
      {!isShared && (
        <CardContent>
          <TranscriptGrid key={`${meeting.id} ${target}`} meetingId={meeting.id} target={target} />
        </CardContent>
      )}
    </Card>
  );
}

function TranscriptGrid({ meetingId, target }: { meetingId: string; target: number | undefined }) {
  const grid = useGridState({ id: "position", desc: false }, PAGE_SIZE, Math.floor((target ?? 0) / PAGE_SIZE));
  const columns = useMemo(() => getColumns(target), [target]);
  const { data, isError, refetch } = useTranscript(meetingId, grid);

  return (
    <DataGrid
      label="Transcript"
      columns={columns}
      state={grid}
      page={data}
      isError={isError}
      onRetry={() => void refetch()}
      emptyText="The transcript is empty."
      hasSearch={false}
    />
  );
}
