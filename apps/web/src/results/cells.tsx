import { Link } from "react-router";
import { Path } from "@/app/navigation";
import { Badge } from "@/components/ui/badge";
import { formatDay } from "@/meetings/format";
import type { Result } from "@/results/results";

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
