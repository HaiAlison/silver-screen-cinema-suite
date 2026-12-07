import { useState, type ReactNode } from "react";
import type { UseMutationResult } from "@tanstack/react-query";
import { Activity, BarChart3, Gauge, Play } from "lucide-react";

import { FormSelect } from "@/components/common/form-select";
import { CinemaShell } from "@/components/layout/cinema-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useReportQueries } from "@/hooks/cinema-queries";
import { formatDateTimeVi, formatVnd } from "@/lib/booking-format";
import { lookupSources } from "@/services/lookup.service";
import type {
  OccupancyReportRow,
  ReportFilterParams,
  ReportGroupBy,
  RevenueReportRow,
  SummaryReportRow,
} from "@/types/report.types";

const GROUP_BY_OPTIONS = [
  { value: "cinema", label: "Cinema" },
  { value: "movie", label: "Movie" },
  { value: "room", label: "Room" },
  { value: "month", label: "Month" },
];

interface ReportColumn<T> {
  key: keyof T & string;
  label: string;
  format?: (value: T[keyof T], row: T) => string;
  align?: "right";
}

const money = { format: (value: unknown) => formatVnd(value as string), align: "right" } as const;
const count = { align: "right" } as const;

const REVENUE_COLUMNS: ReportColumn<RevenueReportRow>[] = [
  { key: "cinema_name", label: "Cinema" },
  { key: "movie_title", label: "Movie" },
  { key: "showtimes", label: "Showtimes", ...count },
  { key: "bookings", label: "Bookings", ...count },
  { key: "tickets_sold", label: "Tickets", ...count },
  { key: "ticket_revenue", label: "Tickets revenue", ...money },
  { key: "combo_revenue", label: "Combos revenue", ...money },
  { key: "discount_amount", label: "Discounts", ...money },
  { key: "net_revenue", label: "Net revenue", ...money },
];

const SUMMARY_COLUMNS: ReportColumn<SummaryReportRow>[] = [
  { key: "group_label", label: "Group" },
  { key: "bookings", label: "Bookings", ...count },
  { key: "tickets_sold", label: "Tickets", ...count },
  { key: "ticket_revenue", label: "Tickets revenue", ...money },
  { key: "combo_revenue", label: "Combos revenue", ...money },
  { key: "discount_amount", label: "Discounts", ...money },
  { key: "net_revenue", label: "Net revenue", ...money },
  { key: "avg_booking_value", label: "Avg. booking", ...money },
];

const OCCUPANCY_COLUMNS: ReportColumn<OccupancyReportRow>[] = [
  { key: "start_time", label: "Starts", format: (value) => formatDateTimeVi(value as string) },
  { key: "movie_title", label: "Movie" },
  { key: "cinema_name", label: "Cinema" },
  { key: "room_name", label: "Room" },
  { key: "status", label: "Status" },
  { key: "seats_sold", label: "Sold", ...count },
  { key: "total_seats", label: "Capacity", ...count },
  {
    key: "occupancy_pct",
    label: "Occupancy",
    align: "right",
    format: (value) => (value === null ? "—" : `${String(value)}%`),
  },
  { key: "net_revenue", label: "Net revenue", ...money },
];

export function ReportsPage() {
  const reports = useReportQueries();
  const [filters, setFilters] = useState<ReportFilterParams>({});
  const [minRevenue, setMinRevenue] = useState("");
  const [groupBy, setGroupBy] = useState<ReportGroupBy>("cinema");
  const [minGroupRevenue, setMinGroupRevenue] = useState("");
  const [maxOccupancy, setMaxOccupancy] = useState("");

  const setFilter = (key: keyof ReportFilterParams, value: string) =>
    setFilters((current) => ({ ...current, [key]: value || undefined }));

  return (
    <CinemaShell title="Reports" eyebrow="DATA & INSIGHTS">
      <div className="mb-6">
        <p className="text-sm text-muted-foreground">
          Revenue and occupancy reports over confirmed bookings. The filters below apply to every
          report.
        </p>
      </div>

      <div className="grid gap-4 border-y border-border py-5 sm:grid-cols-3">
        <Field id="report-date-from" label="From">
          <Input
            id="report-date-from"
            type="date"
            value={filters.date_from ?? ""}
            onChange={(event) => setFilter("date_from", event.target.value)}
          />
        </Field>
        <Field id="report-date-to" label="To">
          <Input
            id="report-date-to"
            type="date"
            value={filters.date_to ?? ""}
            onChange={(event) => setFilter("date_to", event.target.value)}
          />
        </Field>
        <Field id="report-cinema" label="Cinema">
          <FormSelect
            id="report-cinema"
            value={filters.cinema_id ?? ""}
            onChange={(value) => setFilter("cinema_id", value)}
            source={lookupSources.cinemas}
            placeholder="All cinemas"
            clearable
          />
        </Field>
      </div>

      <ReportSection
        icon={<BarChart3 className="size-4" />}
        eyebrow="WHERE · GROUP BY · HAVING"
        title="Revenue by cinema and movie"
        description="By booking date. Keep only pairs whose net revenue reaches a minimum."
        mutation={reports.revenue}
        run={() => reports.revenue.mutate({ ...filters, min_revenue: toNumber(minRevenue) })}
        columns={REVENUE_COLUMNS}
      >
        <Field id="report-min-revenue" label="Minimum net revenue (VND)">
          <Input
            id="report-min-revenue"
            type="number"
            min="0"
            value={minRevenue}
            onChange={(event) => setMinRevenue(event.target.value)}
            placeholder="Any amount"
          />
        </Field>
      </ReportSection>

      <ReportSection
        icon={<Activity className="size-4" />}
        eyebrow="AGGREGATION"
        title="Revenue summary"
        description="Totals and average booking value per cinema, movie, room or month."
        mutation={reports.summary}
        run={() =>
          reports.summary.mutate({
            ...filters,
            group_by: groupBy,
            min_revenue: toNumber(minGroupRevenue),
          })
        }
        columns={SUMMARY_COLUMNS}
      >
        <Field id="report-group-by" label="Group by">
          <FormSelect
            id="report-group-by"
            value={groupBy}
            onChange={(value) => setGroupBy(value as ReportGroupBy)}
            options={GROUP_BY_OPTIONS}
          />
        </Field>
        <Field id="report-min-group-revenue" label="Minimum net revenue (VND)">
          <Input
            id="report-min-group-revenue"
            type="number"
            min="0"
            value={minGroupRevenue}
            onChange={(event) => setMinGroupRevenue(event.target.value)}
            placeholder="Any amount"
          />
        </Field>
      </ReportSection>

      <ReportSection
        icon={<Gauge className="size-4" />}
        eyebrow="OCCUPANCY"
        title="Showtime occupancy"
        description="By showtime date. Seats sold against room capacity, newest first."
        mutation={reports.occupancy}
        run={() => reports.occupancy.mutate({ ...filters, max_occupancy: toNumber(maxOccupancy) })}
        columns={OCCUPANCY_COLUMNS}
      >
        <Field id="report-max-occupancy" label="Maximum occupancy (%)">
          <Input
            id="report-max-occupancy"
            type="number"
            min="0"
            max="100"
            value={maxOccupancy}
            onChange={(event) => setMaxOccupancy(event.target.value)}
            placeholder="Any"
          />
        </Field>
      </ReportSection>
    </CinemaShell>
  );
}

function toNumber(value: string): number | undefined {
  return value === "" ? undefined : Number(value);
}

function Field({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}

/** One report: its own fields, a run button and the result table. */
function ReportSection<T extends object, P>({
  icon,
  eyebrow,
  title,
  description,
  mutation,
  run,
  columns,
  children,
}: {
  icon: ReactNode;
  eyebrow: string;
  title: string;
  description: string;
  mutation: UseMutationResult<T[], Error, P>;
  run: () => void;
  columns: ReportColumn<T>[];
  children: ReactNode;
}) {
  return (
    <section className="border-b border-border py-6">
      <div className="mb-5 flex items-start gap-3">
        <span className="flex size-9 items-center justify-center border border-primary/30 bg-primary/10 text-primary">
          {icon}
        </span>
        <div>
          <p className="text-xs font-semibold uppercase text-primary">{eyebrow}</p>
          <h2 className="mt-1 text-lg font-semibold">{title}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        </div>
      </div>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          run();
        }}
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {children}
        <div className="flex items-end">
          <Button type="submit" className="w-full" disabled={mutation.isPending}>
            <Play className="mr-2 size-4" />
            {mutation.isPending ? "Running…" : "Run report"}
          </Button>
        </div>
      </form>
      <ReportResult
        rows={mutation.data}
        isLoading={mutation.isPending}
        error={mutation.error}
        submitted={mutation.isSuccess}
        onRetry={run}
        columns={columns}
      />
    </section>
  );
}

function ReportResult<T extends object>({
  rows,
  isLoading,
  error,
  submitted,
  onRetry,
  columns,
}: {
  rows: T[] | undefined;
  isLoading: boolean;
  error: Error | null;
  submitted: boolean;
  onRetry: () => void;
  columns: ReportColumn<T>[];
}) {
  if (!submitted && !isLoading && !error) return null;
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
                  <th
                    key={column.key}
                    className={`px-3 py-3 font-medium ${column.align === "right" ? "text-right" : ""}`}
                  >
                    {column.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={index} className="border-b border-border last:border-0">
                  {columns.map((column) => {
                    const value = row[column.key];
                    return (
                      <td
                        key={column.key}
                        className={`px-3 py-3 text-sm ${column.align === "right" ? "text-right tabular-nums" : ""}`}
                      >
                        {column.format
                          ? column.format(value, row)
                          : value === null || value === undefined
                            ? "—"
                            : String(value)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
