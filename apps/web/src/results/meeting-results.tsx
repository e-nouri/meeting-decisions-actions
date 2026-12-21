import { type ColumnDef, createColumnHelper } from "@tanstack/react-table";
import { useMemo } from "react";
import { DataGrid, type GridFeatures } from "@/components/data-grid/data-grid";
import { useGridState } from "@/components/data-grid/grid-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Confidence, DueDate, Owner, ResultWithQuote } from "@/results/cells";
import { ExtractionSummary } from "@/results/extraction-summary";
import { isActive, type Result, ResultKind, useExtraction, useMeetingResults } from "@/results/results";

type OpenQuote = (position: number) => void;
type MeetingResultsProps = { meetingId: string; onOpenQuote: OpenQuote };

export function MeetingResults({ meetingId, onOpenQuote }: MeetingResultsProps) {
  const { data, isError } = useExtraction(meetingId);
  if (!data && !isError) return <Skeleton className="h-60" aria-label="The results load" />;
  const extraction = data?.extraction ?? null;
  const props = { meetingId, onOpenQuote, extractedAt: extraction?.updatedAt ?? "" };

  return (
    <div className="flex flex-col gap-4">
      <ExtractionSummary extraction={extraction} isError={isError} />
      {!isActive(extraction) && (
        <>
          <ResultGrid {...props} kind={ResultKind.Decision} title="Decisions" emptyText="No decision in this meeting." />
          <ResultGrid {...props} kind={ResultKind.Action} title="Actions" emptyText="No action in this meeting." />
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

function getColumns(kind: ResultKind, title: string, onOpenQuote: OpenQuote): ColumnDef<GridFeatures, Result, any>[] {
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
  return kind === ResultKind.Action ? [text, owner, due, confidence] : [text, confidence];
}

function ResultGrid({ meetingId, kind, title, emptyText, extractedAt, onOpenQuote }: ResultGridProps) {
  const grid = useGridState({ id: "text", desc: false });
  const { data, isError, refetch } = useMeetingResults(meetingId, kind, extractedAt, grid);
  const columns = useMemo(() => getColumns(kind, title, onOpenQuote), [kind, title, onOpenQuote]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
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
