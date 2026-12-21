import { CrownIcon, type LucideIcon, Share2Icon, UsersIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { MeetingAccess } from "@/meetings/meetings";

const content: Record<MeetingAccess, { text: string; icon: LucideIcon }> = {
  [MeetingAccess.Owner]: { text: "Owner", icon: CrownIcon },
  [MeetingAccess.Participant]: { text: "Participant", icon: UsersIcon },
  [MeetingAccess.Shared]: { text: "Shared with me", icon: Share2Icon },
};

export function AccessBadge({ access }: { access: MeetingAccess }) {
  const { text, icon: Icon } = content[access];
  return (
    <Badge variant="outline">
      <Icon data-icon="inline-start" />
      {text}
    </Badge>
  );
}
