import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, TicketCheck, X } from "lucide-react";

import { AsyncDataView } from "@/components/common/async-data-view";
import { CinemaShell } from "@/components/layout/cinema-shell";
import { StatusBadge, formatCurrency, formatDateTime } from "@/pages/dashboard-page";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useEntityList } from "@/hooks/cinema-queries";
import { bookingService } from "@/services/booking.service";
import { cinemaQueryKeys } from "@/hooks/cinema-queries";
import type { Booking, BookingStatus } from "@/types/booking.types";
import type { FilterParams } from "@/types/common.types";

export function BookingsPage() {
  const [selected, setSelected] = useState<Booking | null>(null);
  const [status, setStatus] = useState("all");
  const [cinemaId, setCinemaId] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const params = useMemo<FilterParams>(
    () => ({
      offset: page,
      limit: 20,
      ...(status !== "all" ? { status } : {}),
      ...(cinemaId ? { cinemaId } : {}),
      ...(dateFrom ? { dateFrom } : {}),
      ...(dateTo ? { dateTo } : {}),
      ...(search ? { search } : {}),
      sortBy: "created_at",
      sortOrder: "desc",
    }),
    [page, status, cinemaId, dateFrom, dateTo, search],
  );
  const query = useEntityList("bookings", bookingService, params);
  const details = useQuery({
    queryKey: [...cinemaQueryKeys.entities("bookings"), "detail", selected?.id],
    queryFn: () => bookingService.getDetails(selected?.id ?? ""),
    enabled: Boolean(selected?.id),
  });

  const resetFilters = () => {
    setStatus("all");
    setCinemaId("");
    setDateFrom("");
    setDateTo("");
    setSearch("");
    setPage(1);
  };

  return (
    <CinemaShell title="Bookings" eyebrow="RESERVATIONS">
      <div className="mb-7">
        <p className="text-sm text-muted-foreground">
          Track reservations, payment status, and customer selections.
        </p>
      </div>
      <div className="mb-4 grid gap-3 border-y border-border py-4 sm:grid-cols-2 xl:grid-cols-5">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Booking code or customer"
            aria-label="Search bookings"
          />
        </div>
        <Select
          value={status}
          onValueChange={(value) => {
            setStatus(value);
            setPage(1);
          }}
        >
          <SelectTrigger aria-label="Filter booking status">
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="confirmed">Confirmed</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
            <SelectItem value="expired">Expired</SelectItem>
          </SelectContent>
        </Select>
        <Input
          value={cinemaId}
          onChange={(event) => {
            setCinemaId(event.target.value);
            setPage(1);
          }}
          placeholder="Cinema ID"
          aria-label="Filter by cinema ID"
        />
        <Input
          type="date"
          value={dateFrom}
          onChange={(event) => {
            setDateFrom(event.target.value);
            setPage(1);
          }}
          aria-label="Start date"
        />
        <Input
          type="date"
          value={dateTo}
          onChange={(event) => {
            setDateTo(event.target.value);
            setPage(1);
          }}
          aria-label="End date"
        />
      </div>
      <div className="mb-4 flex items-center justify-between">
        <p className="text-xs text-muted-foreground">
          {query.data ? `${query.data.totalItems} reservations` : ""}
        </p>
        <Button variant="ghost" size="sm" onClick={resetFilters}>
          <X className="mr-2 size-3.5" /> Clear filters
        </Button>
      </div>
      <AsyncDataView
        data={query.data?.results}
        isLoading={query.isLoading}
        error={query.error}
        onRetry={() => void query.refetch()}
        emptyTitle="No bookings found"
        emptyDescription="Reservations matching these filters will appear here."
      >
        {(rows) => (
          <div className="overflow-x-auto border-b border-border">
            <table className="w-full min-w-[960px] text-left">
              <thead>
                <tr className="border-y border-border text-xs uppercase text-muted-foreground">
                  <th className="py-3 font-medium">Booking</th>
                  <th className="py-3 font-medium">Booked at</th>
                  <th className="py-3 font-medium">Customer</th>
                  <th className="py-3 font-medium">Showtime</th>
                  <th className="py-3 font-medium">Seats</th>
                  <th className="py-3 text-right font-medium">Total</th>
                  <th className="py-3 text-center font-medium">Status</th>
                  <th className="py-3">
                    <span className="sr-only">View</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((booking) => (
                  <tr key={booking.id} className="border-b border-border last:border-0">
                    <td className="py-4 font-mono text-sm font-semibold">{booking.booking_code}</td>
                    <td className="py-4 text-sm text-muted-foreground">
                      {formatDateTime(booking.booking_time ?? booking.created_at)}
                    </td>
                    <td className="py-4 text-sm">
                      <p>{booking.customer_name}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {booking.customer_email}
                      </p>
                    </td>
                    <td className="py-4 text-sm">
                      <p>{booking.movie_title}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {booking.cinema_name} · {booking.room_name} ·{" "}
                        {formatDateTime(booking.show_time)}
                      </p>
                    </td>
                    <td className="py-4 text-sm tabular-nums">{booking.seat_count}</td>
                    <td className="py-4 text-right text-sm font-medium tabular-nums">
                      {formatCurrency(Number(booking.final_amount))}
                    </td>
                    <td className="py-4 text-center">
                      <StatusBadge status={booking.status} />
                    </td>
                    <td className="py-4 text-right">
                      <Button variant="outline" size="sm" onClick={() => setSelected(booking)}>
                        Details
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AsyncDataView>
      {query.data && query.data.totalItems > query.data.limit && (
        <div className="flex items-center justify-between py-4">
          <p className="text-xs text-muted-foreground">
            Page {page} of {query.data.totalPages}
          </p>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1}
              onClick={() => setPage((current) => current - 1)}
            >
              Previous
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={page >= query.data.totalPages}
              onClick={() => setPage((current) => current + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      <Dialog
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      >
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Booking details</DialogTitle>
            <DialogDescription>Reservation record and payment breakdown.</DialogDescription>
          </DialogHeader>
          {details.isLoading ? (
            <div className="space-y-3">
              <div className="h-5 animate-pulse bg-muted" />
              <div className="h-16 animate-pulse bg-muted" />
              <div className="h-24 animate-pulse bg-muted" />
            </div>
          ) : details.error ? (
            <div
              role="alert"
              className="space-y-3 border border-destructive/30 bg-destructive/5 p-4"
            >
              <p className="text-sm">{details.error.message}</p>
              <Button size="sm" variant="outline" onClick={() => void details.refetch()}>
                Try again
              </Button>
            </div>
          ) : (
            details.data && <BookingDetails booking={details.data} />
          )}
        </DialogContent>
      </Dialog>
    </CinemaShell>
  );
}

function BookingDetails({ booking }: { booking: Booking }) {
  const discount = Number(booking.discount_amount);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <p className="font-mono text-sm font-semibold">{booking.booking_code}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Booked {formatDateTime(booking.booking_time ?? booking.created_at)}
          </p>
        </div>
        <StatusBadge status={booking.status} />
      </div>
      <section className="grid gap-4 text-sm sm:grid-cols-2">
        <div>
          <h3 className="mb-2 font-semibold">Customer</h3>
          <p>{booking.customer_name}</p>
          <p className="text-muted-foreground">{booking.customer_email}</p>
          {booking.customer_phone && (
            <p className="text-muted-foreground">{booking.customer_phone}</p>
          )}
        </div>
        <div>
          <h3 className="mb-2 font-semibold">Screening</h3>
          <p>{booking.movie_title}</p>
          <p className="text-muted-foreground">
            {booking.cinema_name} · {booking.room_name}
          </p>
          <p className="text-muted-foreground">{formatDateTime(booking.show_time)}</p>
          <p className="text-muted-foreground">
            {booking.seat_count} seat{booking.seat_count === 1 ? "" : "s"}
          </p>
        </div>
      </section>
      {booking.details && booking.details.length > 0 && (
        <section>
          <h3 className="mb-3 text-sm font-semibold">Reserved items</h3>
          <div className="divide-y divide-border border-y border-border">
            {booking.details.map((detail) => (
              <div key={detail.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                <p>
                  {detail.seatLabel || detail.comboName || "Booking item"}
                  {detail.quantity && detail.quantity > 1 ? ` × ${detail.quantity}` : ""}
                </p>
                <p className="tabular-nums">
                  {formatCurrency(detail.unitPrice * (detail.quantity ?? 1))}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
      <section className="space-y-2 border-t border-border pt-4 text-sm">
        <Row label="Tickets" value={formatCurrency(Number(booking.ticket_total))} />
        <Row label="Combos" value={formatCurrency(Number(booking.combo_total))} />
        <Row
          label={booking.promotion_code ? `Discount (${booking.promotion_code})` : "Discount"}
          value={`−${formatCurrency(discount)}`}
        />
        {booking.points_used > 0 && <Row label="Points used" value={String(booking.points_used)} />}
        <div className="flex justify-between border-t border-border pt-3 font-semibold">
          <span>Final amount</span>
          <span>{formatCurrency(Number(booking.final_amount))}</span>
        </div>
        <Row label="Points earned" value={`+${booking.points_earned}`} />
        {booking.status === "pending" && booking.expire_at && (
          <Row label="Expires at" value={formatDateTime(booking.expire_at)} />
        )}
        {booking.confirmed_at && (
          <Row label="Confirmed at" value={formatDateTime(booking.confirmed_at)} />
        )}
      </section>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  );
}
