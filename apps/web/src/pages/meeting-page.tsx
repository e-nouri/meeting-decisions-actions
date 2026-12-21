import { ArrowLeftIcon } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router";
import { ApiError } from "@/app/api";
import { Path } from "@/app/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MeetingDetails } from "@/meetings/meeting-details";
import { type MeetingDetails as Details, MeetingAccess, useMeeting } from "@/meetings/meetings";
import { ShareCard } from "@/meetings/share-card";
import { Transcript } from "@/meetings/transcript";
import { MeetingResults } from "@/results/meeting-results";

export function MeetingPage() {
  const { meetingId = "" } = useParams();
  const { data: meeting, error, refetch } = useMeeting(meetingId);

  return (
    <div className="flex flex-col items-start gap-4">
      <Button variant="ghost" size="sm" asChild>
        <Link to={Path.Meetings}>
          <ArrowLeftIcon data-icon="inline-start" />
          Meetings
        </Link>
      </Button>
      {meeting ? (
        <div className="grid w-full items-start gap-4 lg:grid-cols-[20rem_minmax(0,1fr)]">
          <div className="flex flex-col gap-4">
            <MeetingDetails meeting={meeting} />
            {meeting.access === MeetingAccess.Owner && <ShareCard meetingId={meeting.id} />}
          </div>
          <MeetingTabs key={meeting.id} meeting={meeting} />
        </div>
      ) : error ? (
        <MeetingError error={error} onRetry={() => void refetch()} />
      ) : (
        <Skeleton className="h-80 w-full lg:w-80" aria-label="The meeting loads" />
      )}
    </div>
  );
}

const Tab = { Results: "results", Transcript: "transcript" } as const;

function MeetingTabs({ meeting }: { meeting: Details }) {
  const [tab, setTab] = useState<string>(Tab.Results);
  const [target, setTarget] = useState<number>();

  function openQuote(position: number) {
    setTarget(position);
    setTab(Tab.Transcript);
  }

  return (
    <Tabs value={tab} onValueChange={setTab} className="min-w-0 gap-4">
      <TabsList>
        <TabsTrigger value={Tab.Results}>Decisions and actions</TabsTrigger>
        <TabsTrigger value={Tab.Transcript}>Transcript</TabsTrigger>
      </TabsList>
      <TabsContent value={Tab.Results}>
        <MeetingResults meeting={meeting} onOpenQuote={openQuote} />
      </TabsContent>
      <TabsContent value={Tab.Transcript}>
        <Transcript meeting={meeting} target={target} />
      </TabsContent>
    </Tabs>
  );
}

function MeetingError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const isNotFound = error instanceof ApiError && error.status === 404;

  return (
    <Card className="w-full" role="alert">
      <Empty>
        <EmptyHeader>
          <EmptyTitle>{isNotFound ? "Meeting not found" : "The meeting is not available"}</EmptyTitle>
          <EmptyDescription>
            {isNotFound ? "It does not exist, or you cannot open it." : "The API does not answer."}
          </EmptyDescription>
        </EmptyHeader>
        {!isNotFound && <Button onClick={onRetry}>Try again</Button>}
      </Empty>
    </Card>
  );
}
