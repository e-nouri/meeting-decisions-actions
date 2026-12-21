import { SparklesIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { type Extraction, ExtractionStatus, useStartExtraction } from "@/results/results";

/** Shown when the meeting has no extraction, or when the last one failed. A blocked one has no button. */
export function StartExtraction({ meetingId, extraction }: { meetingId: string; extraction: Extraction | null }) {
  const { mutate, isPending, isError } = useStartExtraction(meetingId);
  if (extraction && extraction.status !== ExtractionStatus.Failed) return null;
  return (
    <>
      <Button size="sm" disabled={isPending} onClick={() => mutate()}>
        <SparklesIcon data-icon="inline-start" />
        {extraction ? "Try again" : "Extract"}
      </Button>
      {isError && (
        <span role="alert" className="text-sm text-destructive">
          The extraction did not start. Try again.
        </span>
      )}
    </>
  );
}
