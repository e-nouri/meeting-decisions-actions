import { CheckIcon, EllipsisIcon, PencilIcon, Trash2Icon, Undo2Icon, XIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { MeetingDetails } from "@/meetings/meetings";
import { useChangeResult } from "@/results/change-results";
import { ResultDialog } from "@/results/result-dialog";
import { type Result, ResultKind, ResultStatus } from "@/results/results";

/** What a person can do with one result: approve or reject it, correct it, finish it, remove it. */
export function ResultControls({ meeting, result }: { meeting: MeetingDetails; result: Result }) {
  const { mutate, isPending, isError } = useChangeResult(result.id);
  const [isCorrecting, setIsCorrecting] = useState(false);
  const isWaiting = result.status === ResultStatus.Waiting;
  const remove = () => mutate({ status: ResultStatus.Rejected });

  return (
    <div className="flex items-center justify-end gap-1">
      {isError && (
        <span role="alert" className="text-xs text-destructive">
          Not saved
        </span>
      )}
      {isWaiting && (
        <>
          <Button size="sm" disabled={isPending} onClick={() => mutate({ status: ResultStatus.Approved })}>
            <CheckIcon data-icon="inline-start" />
            Approve
          </Button>
          <Button size="sm" variant="outline" disabled={isPending} onClick={remove}>
            <XIcon data-icon="inline-start" />
            Reject
          </Button>
        </>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button size="icon" variant="ghost" aria-label={`More: ${result.text}`} disabled={isPending}>
            <EllipsisIcon />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => setIsCorrecting(true)}>
            <PencilIcon />
            Correct
          </DropdownMenuItem>
          {result.kind === ResultKind.Action && !isWaiting && (
            <DropdownMenuItem onSelect={() => mutate({ done: !result.done })}>
              {result.done ? <Undo2Icon /> : <CheckIcon />}
              {result.done ? "Mark as not done" : "Mark as done"}
            </DropdownMenuItem>
          )}
          {!isWaiting && (
            <DropdownMenuItem variant="destructive" onSelect={remove}>
              <Trash2Icon />
              Remove
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      {isCorrecting && (
        <ResultDialog meeting={meeting} kind={result.kind} result={result} onClose={() => setIsCorrecting(false)} />
      )}
    </div>
  );
}
