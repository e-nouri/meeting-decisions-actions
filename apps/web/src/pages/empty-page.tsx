import { useCurrentPage } from "@/app/navigation";
import { Card } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";

/** Holds the place of a page until the API gives its data. */
export function EmptyPage() {
  const page = useCurrentPage();
  if (!page) return null;

  return (
    <Card className="flex-1">
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <page.icon />
          </EmptyMedia>
          <EmptyTitle>{page.title}</EmptyTitle>
          <EmptyDescription>This page is not connected to the API yet.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    </Card>
  );
}
