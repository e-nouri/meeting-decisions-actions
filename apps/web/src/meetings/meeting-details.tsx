import type { ReactNode } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AccessBadge } from "@/meetings/access-badge";
import { formatDate, formatLanguages, formatMinutes } from "@/meetings/format";
import type { MeetingDetails as Details } from "@/meetings/meetings";

export function MeetingDetails({ meeting }: { meeting: Details }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{meeting.title}</CardTitle>
        <CardDescription>
          {formatDate(meeting.startedAt)}, {formatMinutes(meeting.durationMinutes)}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 text-sm">
        <AccessBadge access={meeting.access} />
        <Detail label="Owner">{meeting.owner}</Detail>
        <Detail label="Language">{formatLanguages(meeting.languages)}</Detail>
        <Detail label="Participants">
          <ul className="flex flex-col gap-2">
            {meeting.participants.map(({ id, name, title }) => (
              <Person key={id} name={name} title={title} />
            ))}
            {meeting.externalParticipants.map(({ name, title, company }) => (
              <Person key={name} name={name} title={`${title}, ${company} (external)`} />
            ))}
          </ul>
        </Detail>
      </CardContent>
    </Card>
  );
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-muted-foreground">{label}</span>
      {children}
    </div>
  );
}

function Person({ name, title }: { name: string; title: string }) {
  return (
    <li className="flex flex-col">
      {name}
      <span className="text-xs text-muted-foreground">{title}</span>
    </li>
  );
}
