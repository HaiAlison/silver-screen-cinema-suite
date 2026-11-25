import { useState } from "react";
import { Activity, BarChart3, CircleAlert, Code2, Play } from "lucide-react";

import { AsyncDataView } from "@/components/common/async-data-view";
import { CinemaShell } from "@/components/layout/cinema-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useReportQueries } from "@/hooks/cinema-queries";
import type { ReportRow } from "@/types/common.types";

export function ReportsPage() {
  const reports = useReportQueries();
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [cinemaId, setCinemaId] = useState("");
  const [minRevenue, setMinRevenue] = useState("");
  const [groupBy, setGroupBy] = useState("cinema");
  const [havingThreshold, setHavingThreshold] = useState("");
  const [functionParams, setFunctionParams] = useState(
    '{\n  "name": "your_function",\n  "arguments": {}\n}',
  );

  const runComplexFilter = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    reports.complexFilter.mutate({
      ...(dateFrom ? { dateFrom } : {}),
      ...(dateTo ? { dateTo } : {}),
      ...(cinemaId ? { cinemaId } : {}),
      ...(minRevenue ? { minRevenue: Number(minRevenue) } : {}),
    });
  };

  const runAggregation = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    reports.aggregation.mutate({
      groupBy,
      ...(havingThreshold ? { havingThreshold: Number(havingThreshold) } : {}),
    });
  };

  const runFunction = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      const parsed: unknown = JSON.parse(functionParams);
      if (!isRecord(parsed)) throw new Error("Enter a JSON object of function parameters.");
      reports.functionCall.mutate(parsed);
    } catch (error) {
      reports.functionCall.reset();
      window.alert(error instanceof Error ? error.message : "Invalid JSON parameters.");
    }
  };

  return (
    <CinemaShell title="Reports" eyebrow="DATA & INSIGHTS">
      <div className="mb-8">
        <p className="text-sm text-muted-foreground">
          Run cinema reporting procedures and database functions.
        </p>
      </div>

      <section className="border-y border-border py-6">
        <div className="mb-5 flex items-start gap-3">
          <span className="flex size-9 items-center justify-center border border-primary/30 bg-primary/10 text-primary">
            <BarChart3 className="size-4" />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase text-primary">
              PROCEDURE · WHERE / HAVING
            </p>
            <h2 className="mt-1 text-lg font-semibold">Revenue and performance filter</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Apply a date range, cinema, or minimum revenue threshold.
            </p>
          </div>
        </div>
        <form onSubmit={runComplexFilter} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <div className="space-y-2">
            <Label htmlFor="report-date-from">From</Label>
            <Input
              id="report-date-from"
              type="date"
              value={dateFrom}
              onChange={(event) => setDateFrom(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="report-date-to">To</Label>
            <Input
              id="report-date-to"
              type="date"
              value={dateTo}
              onChange={(event) => setDateTo(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="report-cinema">Cinema ID</Label>
            <Input
              id="report-cinema"
              value={cinemaId}
              onChange={(event) => setCinemaId(event.target.value)}
              placeholder="Optional"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="report-min-revenue">Minimum revenue</Label>
            <Input
              id="report-min-revenue"
              type="number"
              min="0"
              value={minRevenue}
              onChange={(event) => setMinRevenue(event.target.value)}
              placeholder="Any amount"
            />
          </div>
          <div className="flex items-end">
            <Button type="submit" className="w-full" disabled={reports.complexFilter.isPending}>
              <Play className="mr-2 size-4" />
              {reports.complexFilter.isPending ? "Running…" : "Run query"}
            </Button>
          </div>
        </form>
        <ReportResult
          rows={reports.complexFilter.data}
          isLoading={reports.complexFilter.isPending}
          error={reports.complexFilter.error}
          submitted={reports.complexFilter.isSuccess}
          onRetry={() =>
            reports.complexFilter.mutate({
              ...(dateFrom ? { dateFrom } : {}),
              ...(dateTo ? { dateTo } : {}),
              ...(cinemaId ? { cinemaId } : {}),
              ...(minRevenue ? { minRevenue: Number(minRevenue) } : {}),
            })
          }
        />
      </section>

      <section className="border-b border-border py-6">
        <div className="mb-5 flex items-start gap-3">
          <span className="flex size-9 items-center justify-center border border-chart-2/30 bg-chart-2/10 text-chart-2">
            <Activity className="size-4" />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase text-chart-2">PROCEDURE · AGGREGATION</p>
            <h2 className="mt-1 text-lg font-semibold">Grouped results</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Choose a grouping and an optional HAVING threshold.
            </p>
          </div>
        </div>
        <form onSubmit={runAggregation} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="space-y-2">
            <Label>Group results by</Label>
            <Select value={groupBy} onValueChange={setGroupBy}>
              <SelectTrigger aria-label="Group results by">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="cinema">Cinema</SelectItem>
                <SelectItem value="movie">Movie</SelectItem>
                <SelectItem value="month">Month</SelectItem>
                <SelectItem value="room">Room</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="aggregation-threshold">Minimum aggregate</Label>
            <Input
              id="aggregation-threshold"
              type="number"
              min="0"
              value={havingThreshold}
              onChange={(event) => setHavingThreshold(event.target.value)}
              placeholder="No minimum"
            />
          </div>
          <div className="flex items-end">
            <Button
              type="submit"
              variant="secondary"
              className="w-full"
              disabled={reports.aggregation.isPending}
            >
              <Play className="mr-2 size-4" />
              {reports.aggregation.isPending ? "Running…" : "Run aggregation"}
            </Button>
          </div>
        </form>
        <ReportResult
          rows={reports.aggregation.data}
          isLoading={reports.aggregation.isPending}
          error={reports.aggregation.error}
          submitted={reports.aggregation.isSuccess}
          onRetry={() =>
            reports.aggregation.mutate({
              groupBy,
              ...(havingThreshold ? { havingThreshold: Number(havingThreshold) } : {}),
            })
          }
        />
      </section>

      <section className="border-b border-border py-6">
        <div className="mb-5 flex items-start gap-3">
          <span className="flex size-9 items-center justify-center border border-chart-4/30 bg-chart-4/10 text-chart-4">
            <Code2 className="size-4" />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase text-chart-4">
              FUNCTION · CUSTOM PARAMETERS
            </p>
            <h2 className="mt-1 text-lg font-semibold">Function runner</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Pass function arguments as a JSON object.
            </p>
          </div>
        </div>
        <form onSubmit={runFunction} className="grid gap-4 lg:grid-cols-[1fr_auto] lg:items-end">
          <div className="space-y-2">
            <Label htmlFor="function-params">Function parameters</Label>
            <Textarea
              id="function-params"
              className="min-h-28 font-mono text-xs"
              value={functionParams}
              onChange={(event) => setFunctionParams(event.target.value)}
            />
          </div>
          <Button type="submit" className="lg:min-w-40" disabled={reports.functionCall.isPending}>
            <Play className="mr-2 size-4" />
            {reports.functionCall.isPending ? "Executing…" : "Call function"}
          </Button>
        </form>
        <div aria-live="polite" className="mt-4">
          {reports.functionCall.isPending && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span className="size-2 animate-pulse rounded-full bg-chart-2" />
              Executing function…
            </div>
          )}
          {reports.functionCall.error && (
            <div
              role="alert"
              className="flex items-start gap-3 border border-destructive/30 bg-destructive/5 p-4"
            >
              <CircleAlert className="mt-0.5 size-4 shrink-0 text-destructive" />
              <div>
                <p className="text-sm font-medium">Function call failed</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {reports.functionCall.error.message}
                </p>
                <Button
                  variant="link"
                  className="mt-1 h-auto p-0"
                  onClick={() => {
                    const value: unknown = JSON.parse(functionParams);
                    if (isRecord(value)) reports.functionCall.mutate(value);
                  }}
                >
                  Retry
                </Button>
              </div>
            </div>
          )}
          {reports.functionCall.isSuccess && (
            <div className="border border-chart-2/30 bg-chart-2/5 p-4">
              <p className="mb-2 text-xs font-semibold uppercase text-chart-2">Function result</p>
              <pre className="overflow-x-auto whitespace-pre-wrap break-words font-mono text-xs">
                {formatResult(reports.functionCall.data?.result)}
              </pre>
            </div>
          )}
        </div>
      </section>
    </CinemaShell>
  );
}

function ReportResult({
  rows,
  isLoading,
  error,
  submitted,
  onRetry,
}: {
  rows: ReportRow[] | undefined;
  isLoading: boolean;
  error: Error | null;
  submitted: boolean;
  onRetry: () => void;
}) {
  if (!submitted && !isLoading && !error) return null;
  const columns = rows?.length ? Object.keys(rows[0] ?? {}) : [];
  return (
    <div className="mt-5" aria-live="polite">
      {isLoading && (
        <div className="space-y-2" aria-label="Loading report results" aria-busy="true">
          {Array.from({ length: 3 }, (_, index) => (
            <div key={index} className="h-9 animate-pulse bg-muted" />
          ))}
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 border border-destructive/30 bg-destructive/5 p-4"
        >
          <p className="text-sm">{error.message}</p>
          <Button size="sm" variant="outline" onClick={onRetry}>
            Try again
          </Button>
        </div>
      )}
      {!isLoading && !error && !rows?.length && (
        <div className="border border-dashed border-border px-5 py-8 text-center">
          <p className="text-sm font-medium">No results returned</p>
          <p className="mt-1 text-xs text-muted-foreground">
            The report ran successfully with no matching records.
          </p>
        </div>
      )}
      {!isLoading && !error && rows && rows.length > 0 && (
        <div className="overflow-x-auto border-b border-border">
          <table className="w-full min-w-max text-left">
            <thead>
              <tr className="border-y border-border text-xs uppercase text-muted-foreground">
                {columns.map((column) => (
                  <th key={column} className="px-3 py-3 font-medium">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={index} className="border-b border-border last:border-0">
                  {columns.map((column) => (
                    <td key={column} className="px-3 py-3 text-sm">
                      {String(row[column] ?? "—")}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function formatResult(value: unknown): string {
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(value, null, 2) ?? "No result returned";
  } catch {
    return "Result could not be displayed";
  }
}
