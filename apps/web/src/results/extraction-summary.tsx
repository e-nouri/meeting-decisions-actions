import { LoaderCircleIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { type Extraction, ExtractionStatus, isActive } from "@/results/results";

const FAKE_MODEL = "fake";
const count = new Intl.NumberFormat("en-GB");
// One extraction can cost less than one cent.
const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 4 });

const texts: Record<ExtractionStatus, string> = {
  [ExtractionStatus.Queued]: "The extraction waits for its turn.",
  [ExtractionStatus.Running]: "The extraction runs. You can leave this page.",
  [ExtractionStatus.Done]: "The extraction is done.",
  [ExtractionStatus.Failed]: "The extraction failed.",
  [ExtractionStatus.Blocked]: "This meeting cannot be extracted. Ask your administrator.",
};

/** One line about the extraction: its state and the tokens it used. */
export function ExtractionSummary({ extraction, isError }: { extraction: Extraction | null; isError: boolean }) {
  if (isError) return <p className="text-sm text-muted-foreground">The state of the extraction is not available.</p>;
  if (!extraction) return <p className="text-sm text-muted-foreground">This meeting has no extraction yet.</p>;
  const { status, model, inputTokens, outputTokens, cost, parts, failure } = extraction;

  return (
    <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground" role="status">
      {isActive(extraction) && <LoaderCircleIcon className="size-4 animate-spin" aria-hidden />}
      {texts[status]}
      {failure && <span>Reason: {failure}.</span>}
      {status === ExtractionStatus.Running && parts.total > 1 && (
        <span>
          Parts done: {parts.done} of {parts.total}.
        </span>
      )}
      {status === ExtractionStatus.Done && (
        <span>
          Tokens: {count.format(inputTokens)} read, {count.format(outputTokens)} written. Cost: {cost === null ? "not known" : dollars.format(cost)}.
        </span>
      )}
      {model === FAKE_MODEL && <Badge variant="outline">Fake results</Badge>}
    </p>
  );
}
