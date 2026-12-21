import { createColumnHelper } from "@tanstack/react-table";
import { DataGrid, type GridFeatures } from "@/components/data-grid/data-grid";
import { useGridState } from "@/components/data-grid/grid-state";
import { Card } from "@/components/ui/card";
import { DueDate, MeetingLink, ResultText } from "@/results/cells";
import { DoneButton } from "@/results/done-button";
import { type Result, useActions } from "@/results/results";

// The API gives the order: the oldest due date first, the finished actions last.
const column = createColumnHelper<GridFeatures, Result>();
const columns = column.columns([
  column.display({ id: "text", header: "Action", cell: ({ row }) => <ResultText result={row.original} /> }),
  column.display({ id: "dueDate", header: "Due date", cell: ({ row }) => <DueDate result={row.original} /> }),
  column.display({ id: "meeting", header: "Meeting", cell: ({ row }) => <MeetingLink result={row.original} /> }),
  column.display({
    id: "done",
    header: () => <span className="sr-only">Finish</span>,
    cell: ({ row }) => <DoneButton result={row.original} />,
  }),
]);

export function ActionsPage() {
  const grid = useGridState({ id: "dueDate", desc: false });
  const { data, isError, refetch } = useActions(grid);

  return (
    <Card className="p-4">
      <DataGrid
        label="My actions"
        columns={columns}
        state={grid}
        page={data}
        isError={isError}
        onRetry={() => void refetch()}
        emptyText="No action for you."
      />
    </Card>
  );
}
