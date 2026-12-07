import { Link } from "@tanstack/react-router";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Armchair,
  BarChart3,
  Clapperboard,
  Film,
  Popcorn,
  TicketCheck,
  Users,
  type LucideIcon,
} from "lucide-react";

import { MetricValue } from "@/components/common/async-data-view";
import { CinemaShell } from "@/components/layout/cinema-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useDashboardMetrics, useRecentBookings } from "@/hooks/cinema-queries";
import type { Booking, BookingStatus } from "@/types/booking.types";

const shortcuts: { label: string; path: string; icon: LucideIcon; note: string }[] = [
  { label: "Movies", path: "/movies", icon: Film, note: "Manage the catalogue" },
  { label: "Showtimes", path: "/showtimes", icon: Clapperboard, note: "Build the schedule" },
  { label: "Rooms", path: "/rooms", icon: Armchair, note: "Venue configuration" },
  { label: "Bookings", path: "/bookings", icon: TicketCheck, note: "Reservation activity" },
  { label: "Customers", path: "/users", icon: Users, note: "Membership directory" },
  { label: "Reports", path: "/reports", icon: BarChart3, note: "Query operations data" },
];

export function DashboardPage() {
  const metrics = useDashboardMetrics();
  const bookings = useRecentBookings();
  const metricCards = [
    {
      label: "Total revenue",
      value: metrics.data ? formatCurrency(Number(metrics.data.total_revenue)) : undefined,
      change: toPercent(metrics.data?.revenue_change_pct),
      icon: ArrowUpRight,
    },
    {
      label: "Total bookings",
      value: metrics.data?.total_bookings,
      change: toPercent(metrics.data?.bookings_change_pct),
      icon: TicketCheck,
    },
    { label: "Active movies", value: metrics.data?.active_movies, icon: Film },
    { label: "Registered users", value: metrics.data?.registered_users, icon: Users },
  ];

  return (
    <CinemaShell title="Overview" eyebrow="OPERATIONS">
      <section
        className="mb-9 grid gap-px border border-border bg-border sm:grid-cols-2 xl:grid-cols-4"
        aria-label="Cinema performance metrics"
      >
        {metricCards.map(({ label, value, change, icon: Icon }) => (
          <article key={label} className="min-h-36 bg-card p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">{label}</p>
              <Icon className="size-4 text-primary" />
            </div>
            <MetricValue
              value={value}
              isLoading={metrics.isLoading}
              error={metrics.error}
              onRetry={() => void metrics.refetch()}
            />
            {change !== undefined && !metrics.isLoading && !metrics.error && (
              <p
                className={`mt-2 flex items-center gap-1 text-xs ${change >= 0 ? "text-chart-2" : "text-destructive"}`}
              >
                {change >= 0 ? (
                  <ArrowUpRight className="size-3.5" />
                ) : (
                  <ArrowDownRight className="size-3.5" />
                )}
                {Math.abs(change)}% vs last month
              </p>
            )}
          </article>
        ))}
      </section>

      <section className="mb-10">
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase text-primary">LIVE ACTIVITY</p>
            <h2 className="mt-1 text-xl font-semibold">Recent bookings</h2>
          </div>
          <Button variant="ghost" size="sm" asChild>
            <Link to="/bookings">
              All bookings <ArrowRight className="ml-2 size-4" />
            </Link>
          </Button>
        </div>
        {bookings.isLoading ? (
          <div
            className="space-y-2 border-y border-border py-3"
            aria-label="Loading recent bookings"
          >
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className="h-14 w-full" />
            ))}
          </div>
        ) : bookings.error ? (
          <div
            className="flex flex-col items-center gap-2 border border-destructive/30 bg-destructive/5 px-5 py-8 text-center"
            role="alert"
          >
            <p className="text-sm text-muted-foreground">{bookings.error.message}</p>
            <Button variant="outline" size="sm" onClick={() => void bookings.refetch()}>
              Try again
            </Button>
          </div>
        ) : !bookings.data?.results.length ? (
          <div className="flex flex-col items-center border border-dashed border-border px-6 py-10 text-center">
            <TicketCheck className="size-7 text-muted-foreground" />
            <p className="mt-3 font-medium">No bookings yet</p>
            <p className="mt-1 text-sm text-muted-foreground">New reservations will appear here.</p>
          </div>
        ) : (
          <div className="divide-y divide-border border-y border-border">
            {bookings.data.results.map((booking) => (
              <RecentBooking key={booking.id} booking={booking} />
            ))}
          </div>
        )}
      </section>

      <section>
        <div className="mb-4">
          <p className="text-xs font-semibold uppercase text-primary">QUICK ACCESS</p>
          <h2 className="mt-1 text-xl font-semibold">Workspace</h2>
        </div>
        <div className="grid gap-0 border-y border-border sm:grid-cols-2 xl:grid-cols-3">
          {shortcuts.map(({ label, path, icon: Icon, note }) => (
            <Link
              key={path}
              to={path}
              className="group flex items-center gap-4 border-b border-border px-4 py-5 transition-colors hover:bg-muted/40 sm:even:border-l xl:nth-[3n+2]:border-l xl:nth-[3n]:border-l"
            >
              <span className="flex size-10 shrink-0 items-center justify-center border border-border text-primary">
                <Icon className="size-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{label}</span>
                <span className="mt-1 block text-xs text-muted-foreground">{note}</span>
              </span>
              {label === "Concessions" && (
                <Popcorn className="size-4 text-muted-foreground" aria-hidden="true" />
              )}
              <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-1" />
            </Link>
          ))}
        </div>
      </section>
    </CinemaShell>
  );
}

function RecentBooking({ booking }: { booking: Booking }) {
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 py-4">
      <div className="min-w-32 flex-1">
        <p className="font-mono text-sm font-semibold">{booking.booking_code}</p>
        <p className="mt-1 text-xs text-muted-foreground">
          {booking.customer_name} · {formatDateTime(booking.booking_time ?? booking.created_at)}
        </p>
      </div>
      <p className="text-sm text-muted-foreground">
        {booking.seat_count} seat{booking.seat_count === 1 ? "" : "s"}
      </p>
      <p className="w-28 text-right text-sm font-medium tabular-nums">
        {formatCurrency(Number(booking.final_amount))}
      </p>
      <StatusBadge status={booking.status} />
    </div>
  );
}

export function StatusBadge({ status }: { status: BookingStatus }) {
  const normalized = String(status ?? "").toLowerCase();
  const style =
    normalized === "paid" || normalized === "confirmed"
      ? "border-chart-2/30 bg-chart-2/10 text-chart-2"
      : normalized === "pending"
        ? "border-chart-4/30 bg-chart-4/10 text-chart-4"
        : "border-muted-foreground/25 bg-muted text-muted-foreground";
  return (
    <Badge variant="outline" className={`min-w-24 justify-center rounded-sm font-medium ${style}`}>
      {normalized || "—"}
    </Badge>
  );
}

/** A change percentage from the API, or undefined when there is nothing to compare. */
function toPercent(value: string | null | undefined): number | undefined {
  if (value === null || value === undefined) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function formatCurrency(value: number): string {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatDateTime(value: string): string {
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? value
    : new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(
        parsed,
      );
}
