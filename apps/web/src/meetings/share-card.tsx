import { XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useColleagues, useSetShare } from "@/meetings/shares";

/** The owner chooses who receives the results. */
export function ShareCard({ meetingId }: { meetingId: string }) {
  const { data: colleagues, isError } = useColleagues(meetingId);
  const { mutate, isPending, isError: isNotSaved } = useSetShare(meetingId);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Share the results</CardTitle>
        <CardDescription>A colleague sees the decisions and the actions, not the transcript or the quotes.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 text-sm">
        {colleagues ? (
          <>
            {/* The empty value shows the placeholder again after each choice. */}
            <Select value="" disabled={isPending} onValueChange={(id) => mutate({ id, shared: true })}>
              <SelectTrigger className="w-full" aria-label="Share with">
                <SelectValue placeholder="Choose a colleague" />
              </SelectTrigger>
              <SelectContent>
                {colleagues
                  .filter(({ shared }) => !shared)
                  .map(({ id, name }) => (
                    <SelectItem key={id} value={id}>
                      {name}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
            <ul className="flex flex-col gap-1">
              {colleagues
                .filter(({ shared }) => shared)
                .map(({ id, name }) => (
                  <li key={id} className="flex items-center justify-between">
                    {name}
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Stop the share with ${name}`}
                      disabled={isPending}
                      onClick={() => mutate({ id, shared: false })}
                    >
                      <XIcon />
                    </Button>
                  </li>
                ))}
            </ul>
          </>
        ) : isError ? (
          <p role="alert">The list of colleagues is not available.</p>
        ) : (
          <Skeleton className="h-9" />
        )}
        {isNotSaved && (
          <p role="alert" className="text-destructive">
            The change is not saved. Try again.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
