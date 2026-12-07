import { AlertCircle, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";

export function QueryError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-3 rounded-md border border-destructive/30 bg-destructive/5 px-5 py-10 text-center"
    >
      <AlertCircle className="size-6 text-destructive" />
      <p className="max-w-md text-sm text-muted-foreground">{error.message}</p>
      <Button variant="outline" size="sm" onClick={onRetry}>
        <RotateCcw className="mr-2 size-4" />
        Thử lại
      </Button>
    </div>
  );
}

export function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-md border border-dashed border-border px-6 py-12 text-center">
      <p className="font-medium">{title}</p>
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
    </div>
  );
}
