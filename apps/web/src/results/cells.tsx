import { Link } from "react-router";
import { Path } from "@/app/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDay, formatTime } from "@/meetings/format";
import { type Result, ResultOrigin, ResultStatus } from "@/results/results";

// en-CA writes a day as the API does: 2026-10-08.
const today = () => new Intl.DateTimeFormat("en-CA").format(new Date());

export function DueDate({ result: { dueDate, done } }: { result: Result }) {
  if (done) return <Badge className="bg-success text-success-foreground">Done</Badge>;
  if (!dueDate) return <span className="text-muted-foreground">No date</span>;
  if (dueDate >= today()) return formatDay(dueDate);
  return (
    <span className="flex items-center gap-2">
      {formatDay(dueDate)}
      <Badge variant="destructive">Late</Badge>
    </span>
  );
}

export function MeetingLink({ result: { meeting } }: { result: Result }) {
  return (
    <Link to={`${Path.Meetings}/${meeting.id}`} className="underline-offset-4 hover:underline">
      {meeting.title}
    </Link>
  );
}

export function ResultText({ result }: { result: Result }) {
  return <p className="min-w-60 font-medium whitespace-normal">{result.text}</p>;
}

export function Owner({ result: { owner } }: { result: Result }) {
  if (!owner) return <span className="text-muted-foreground">No owner</span>;
  return owner.name;
}

/** How sure the extraction is. A result that waits needs a person. */
export function Confidence({ result: { confidence, status, edited, origin } }: { result: Result }) {
  return (
    <span className="flex items-center gap-2 tabular-nums">
      {confidence !== null && `${Math.round(confidence * 100)}%`}
      {status === ResultStatus.Waiting && <Badge className="bg-warning text-warning-foreground">To approve</Badge>}
      {origin === ResultOrigin.Person ? (
        <Badge variant="outline">Added by a person</Badge>
      ) : (
        edited && <Badge variant="outline">Reviewed</Badge>
      )}
    </span>
  );
}

/** The text, and the words of the meeting below it. A click opens the transcript at this place. */
export function ResultWithQuote({ result, onOpenQuote }: { result: Result; onOpenQuote: (position: number) => void }) {
  const { quote } = result;
  return (
    <div className="flex flex-col items-start gap-1">
      <ResultText result={result} />
      {quote && (
        <Button
          variant="link"
          className="h-auto p-0 text-left text-xs whitespace-normal text-muted-foreground"
          title="Show it in the transcript"
          onClick={() => onOpenQuote(quote.position)}
        >
          {formatTime(quote.startSeconds)} “{quote.text}”
        </Button>
      )}
    </div>
  );
}
