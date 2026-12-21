import { createColumnHelper } from "@tanstack/react-table";
import { DataGrid, type GridFeatures } from "@/components/data-grid/data-grid";
import { useGridState } from "@/components/data-grid/grid-state";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatTime } from "@/meetings/format";
import { type Meeting, MeetingAccess, type TranscriptTurn, useTranscript } from "@/meetings/meetings";

const column = createColumnHelper<GridFeatures, TranscriptTurn>();
const columns = column.columns([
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
    cell: ({ getValue }) => <p className="whitespace-normal">{getValue()}</p>,
  }),
]);

export function Transcript({ meeting }: { meeting: Meeting }) {
  const isShared = meeting.access === MeetingAccess.Shared;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Transcript</CardTitle>
        {isShared && <CardDescription>Only the owner and the participants can read it.</CardDescription>}
      </CardHeader>
      {!isShared && (
        <CardContent>
          <TranscriptGrid key={meeting.id} meetingId={meeting.id} />
        </CardContent>
      )}
    </Card>
  );
}

function TranscriptGrid({ meetingId }: { meetingId: string }) {
  const grid = useGridState({ id: "position", desc: false }, 50);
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
