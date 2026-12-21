import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function UsersError({ onRetry }: { onRetry: () => void }) {
  return (
    <Card role="alert">
      <CardHeader>
        <CardTitle>The users are not available</CardTitle>
        <CardDescription>The API does not answer. It can need some seconds to start.</CardDescription>
      </CardHeader>
      <CardContent>
        <Button className="w-full" onClick={onRetry}>
          Try again
        </Button>
      </CardContent>
    </Card>
  );
}
