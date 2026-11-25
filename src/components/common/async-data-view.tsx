import { AlertCircle, Inbox, RotateCcw } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

interface AsyncDataViewProps<T> {
  data: T[] | undefined;
  isLoading: boolean;
  error: Error | null;
  onRetry: () => void;
  emptyTitle: string;
  emptyDescription: string;
  children: (data: T[]) => ReactNode;
}

export function AsyncDataView<T>({
  data,
  isLoading,
  error,
  onRetry,
  emptyTitle,
  emptyDescription,
  children,
}: AsyncDataViewProps<T>) {
  if (isLoading) {
    return (
      <div className="space-y-3" aria-label="Loading records" aria-busy="true">
        {Array.from({ length: 5 }, (_, index) => (
          <Skeleton key={index} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="flex flex-col items-center gap-3 border border-destructive/30 bg-destructive/5 px-5 py-10 text-center"
      >
        <AlertCircle className="size-6 text-destructive" aria-hidden="true" />
        <div>
          <p className="font-medium">We couldn’t load this information</p>
          <p className="mt-1 max-w-lg text-sm text-muted-foreground">{error.message}</p>
        </div>
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RotateCcw className="mr-2 size-4" /> Try again
        </Button>
      </div>
    );
  }

  if (!data?.length) {
    return (
      <div className="flex flex-col items-center justify-center border border-dashed border-border px-6 py-16 text-center">
        <Inbox className="size-8 text-muted-foreground" aria-hidden="true" />
        <h3 className="mt-4 font-semibold">{emptyTitle}</h3>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">{emptyDescription}</p>
      </div>
    );
  }

  return <>{children(data)}</>;
}

export function MetricValue({
  value,
  isLoading,
  error,
  onRetry,
  emptyLabel = "—",
}: {
  value: string | number | undefined;
  isLoading: boolean;
  error: Error | null;
  onRetry: () => void;
  emptyLabel?: string;
}) {
  if (isLoading) return <Skeleton className="mt-3 h-8 w-28" />;
  if (error) {
    return (
      <Button variant="link" className="mt-2 h-auto p-0 text-xs text-destructive" onClick={onRetry}>
        Couldn’t load · Retry
      </Button>
    );
  }
  return <p className="mt-3 text-2xl font-semibold tabular-nums">{value ?? emptyLabel}</p>;
}
