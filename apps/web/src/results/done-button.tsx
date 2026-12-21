import { CheckIcon, Undo2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useChangeResult } from "@/results/change-results";
import type { Result } from "@/results/results";

/** Marks an action as done, or as not done. A person who only received the meeting has no button. */
export function DoneButton({ result }: { result: Result }) {
  const { mutate, isPending, isError } = useChangeResult(result.id);
  if (!result.canEdit) return null;
  return (
    <Button variant="outline" size="sm" disabled={isPending} onClick={() => mutate({ done: !result.done })}>
      {result.done ? <Undo2Icon data-icon="inline-start" /> : <CheckIcon data-icon="inline-start" />}
      {isError ? "Not saved, try again" : result.done ? "Not done" : "Done"}
    </Button>
  );
}
