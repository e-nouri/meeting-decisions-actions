import { createColumnHelper } from "@tanstack/react-table";
import { DataGrid, type GridFeatures } from "@/components/data-grid/data-grid";
import { useGridState } from "@/components/data-grid/grid-state";
import { Card } from "@/components/ui/card";
import { AccessBadge } from "@/meetings/access-badge";
import { type Meeting, MeetingSort, useMeetings } from "@/meetings/meetings";

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" });

const column = createColumnHelper<GridFeatures, Meeting>();
const columns = column.columns([
  column.accessor("title", {
    id: MeetingSort.Title,
    header: "Meeting",
    cell: ({ getValue }) => <span className="font-medium">{getValue()}</span>,
  }),
  column.accessor("startedAt", {
    id: MeetingSort.StartedAt,
    header: "Date",
    cell: ({ getValue }) => dateFormat.format(new Date(getValue())),
  }),
  column.accessor("durationMinutes", {
    id: MeetingSort.Duration,
    header: "Duration",
    cell: ({ getValue }) => `${getValue()} min`,
  }),
  column.accessor("owner", { header: "Owner", enableSorting: false }),
  column.accessor("access", {
    header: "Access",
    enableSorting: false,
    cell: ({ getValue }) => <AccessBadge access={getValue()} />,
  }),
]);

export function MeetingsPage() {
  const grid = useGridState({ id: MeetingSort.StartedAt, desc: true });
  const { data, isError, refetch } = useMeetings(grid);

  return (
    <Card className="p-4">
      <DataGrid
        label="Meetings"
        columns={columns}
        state={grid}
        page={data}
        isError={isError}
        onRetry={() => void refetch()}
        emptyText="No meeting to show."
      />
    </Card>
  );
}
