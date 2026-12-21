import { type ColumnDef, createColumnHelper } from "@tanstack/react-table";
import { PlusIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { DataGrid, type GridFeatures } from "@/components/data-grid/data-grid";
import { useGridState } from "@/components/data-grid/grid-state";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { MeetingAccess, type MeetingDetails } from "@/meetings/meetings";
import { Confidence, DueDate, Owner, ResultWithQuote } from "@/results/cells";
import { ExtractionSummary } from "@/results/extraction-summary";
import { ResultControls } from "@/results/result-controls";
import { ResultDialog } from "@/results/result-dialog";
import { StartExtraction } from "@/results/start-extraction";
import { ExtractionStatus, isActive, type Result, ResultKind, useExtraction, useMeetingResults } from "@/results/results";

type OpenQuote = (position: number) => void;
type MeetingResultsProps = { meeting: MeetingDetails; onOpenQuote: OpenQuote };

export function MeetingResults({ meeting, onOpenQuote }: MeetingResultsProps) {
  const { data, isError } = useExtraction(meeting.id);
  if (!data && !isError) return <Skeleton className="h-60" aria-label="The results load" />;
  const extraction = data?.extraction ?? null;
  // Only a finished extraction can say that the meeting has nothing.
  const place = extraction?.status === ExtractionStatus.Done ? "in this meeting" : "yet";
  const props = { meeting, onOpenQuote, extractedAt: extraction?.updatedAt ?? "" };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <ExtractionSummary extraction={extraction} isError={isError} />
        {data && meeting.access !== MeetingAccess.Shared && (
          <StartExtraction meetingId={meeting.id} extraction={extraction} />
        )}
      </div>
      {!isActive(extraction) && (
        <>
          <ResultGrid {...props} kind={ResultKind.Decision} title="Decisions" emptyText={`No decision ${place}.`} />
          <ResultGrid {...props} kind={ResultKind.Action} title="Actions" emptyText={`No action ${place}.`} />
        </>
      )}
    </div>
  );
}

type ResultGridProps = MeetingResultsProps & {
  kind: ResultKind;
  title: string;
  emptyText: string;
  extractedAt: string;
};

const column = createColumnHelper<GridFeatures, Result>();

type Columns = ColumnDef<GridFeatures, Result, any>[];

function getColumns(meeting: MeetingDetails, kind: ResultKind, title: string, onOpenQuote: OpenQuote): Columns {
  const text = column.display({
    id: "text",
    header: title,
    cell: ({ row }) => <ResultWithQuote result={row.original} onOpenQuote={onOpenQuote} />,
  });
  const owner = column.display({ id: "owner", header: "Owner", cell: ({ row }) => <Owner result={row.original} /> });
  const due = column.display({ id: "due", header: "Due date", cell: ({ row }) => <DueDate result={row.original} /> });
  const confidence = column.display({
    id: "confidence",
    header: "Confidence",
    cell: ({ row }) => <Confidence result={row.original} />,
  });
  const controls = column.display({
    id: "controls",
    header: () => <span className="sr-only">Correct</span>,
    cell: ({ row }) => <ResultControls meeting={meeting} result={row.original} />,
  });
  const columns = kind === ResultKind.Action ? [text, owner, due, confidence] : [text, confidence];
  return meeting.access === MeetingAccess.Shared ? columns : [...columns, controls];
}

function ResultGrid({ meeting, kind, title, emptyText, extractedAt, onOpenQuote }: ResultGridProps) {
  const grid = useGridState({ id: "text", desc: false });
  const { data, isError, refetch } = useMeetingResults(meeting.id, kind, extractedAt, grid);
  const columns = useMemo(() => getColumns(meeting, kind, title, onOpenQuote), [meeting, kind, title, onOpenQuote]);
  const [isAdding, setIsAdding] = useState(false);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {meeting.access !== MeetingAccess.Shared && (
          <CardAction>
            <Button variant="outline" size="sm" onClick={() => setIsAdding(true)}>
              <PlusIcon data-icon="inline-start" />
              Add
            </Button>
            {isAdding && <ResultDialog meeting={meeting} kind={kind} onClose={() => setIsAdding(false)} />}
          </CardAction>
        )}
      </CardHeader>
      <CardContent>
        <DataGrid
          label={title}
          columns={columns}
          state={grid}
          page={data}
          isError={isError}
          onRetry={() => void refetch()}
          emptyText={emptyText}
          hasSearch={false}
        />
      </CardContent>
    </Card>
  );
}
