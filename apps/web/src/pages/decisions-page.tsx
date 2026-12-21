import { createColumnHelper } from "@tanstack/react-table";
import { DataGrid, type GridFeatures } from "@/components/data-grid/data-grid";
import { useGridState } from "@/components/data-grid/grid-state";
import { Card } from "@/components/ui/card";
import { formatDate } from "@/meetings/format";
import { MeetingLink, ResultText } from "@/results/cells";
import { type Result, useDecisions } from "@/results/results";

// The API gives the order: the newest meeting first.
const column = createColumnHelper<GridFeatures, Result>();
const columns = column.columns([
  column.display({ id: "text", header: "Decision", cell: ({ row }) => <ResultText result={row.original} /> }),
  column.display({ id: "meeting", header: "Meeting", cell: ({ row }) => <MeetingLink result={row.original} /> }),
  column.display({ id: "date", header: "Date", cell: ({ row }) => formatDate(row.original.meeting.startedAt) }),
]);

export function DecisionsPage() {
  const grid = useGridState({ id: "date", desc: true });
  const { data, isError, refetch } = useDecisions(grid);

  return (
    <Card className="p-4">
      <DataGrid
        label="Decisions"
        columns={columns}
        state={grid}
        page={data}
        isError={isError}
        onRetry={() => void refetch()}
        emptyText="No decision to show."
      />
    </Card>
  );
}
