import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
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
import { useBookingDetail } from "@/hooks/booking-flow-queries";
import { bookingService } from "@/services/booking.service";
import type { Booking, BookingDetailRecord, BookingStatus } from "@/types/booking.types";
import type { FilterParams } from "@/types/common.types";

export function BookingsPage() {
  const [selected, setSelected] = useState<Booking | null>(null);
  const [status, setStatus] = useState("all");
  const [cinemaId, setCinemaId] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  // Debounce the search box so every keystroke does not hit the API.
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);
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
  const details = useBookingDetail(selected?.id);

  const resetFilters = () => {
    setStatus("all");
    setCinemaId("");
    setDateFrom("");
    setDateTo("");
    setSearchInput("");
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
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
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

function BookingDetails({ booking }: { booking: BookingDetailRecord }) {
  const discount = Number(booking.discount_amount);
  const activeSeats = booking.tickets.filter((ticket) => ticket.status !== "cancelled").length;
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
            {activeSeats} seat{activeSeats === 1 ? "" : "s"}
          </p>
        </div>
      </section>
      <section>
        <h3 className="mb-3 text-sm font-semibold">Tickets</h3>
        {booking.tickets.length === 0 ? (
          <p className="text-sm text-muted-foreground">No tickets on this booking.</p>
        ) : (
          <div className="divide-y divide-border border-y border-border">
            {booking.tickets.map((ticket) => (
              <div key={ticket.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                <div className={ticket.status === "cancelled" ? "opacity-50" : undefined}>
                  <p className="font-medium">
                    Seat {ticket.seat_label}
                    {ticket.seat_type ? ` · ${ticket.seat_type.toUpperCase()}` : ""}
                  </p>
                  <p className="font-mono text-xs text-muted-foreground">
                    #{ticket.ticket_no ?? "—"} · {ticket.qrcode ?? "no code"} · {ticket.status}
                  </p>
                </div>
                <p className="tabular-nums">{formatCurrency(Number(ticket.price))}</p>
              </div>
            ))}
          </div>
        )}
      </section>
      {booking.combos.length > 0 && (
        <section>
          <h3 className="mb-3 text-sm font-semibold">Combos</h3>
          <div className="divide-y divide-border border-y border-border">
            {booking.combos.map((combo) => (
              <div
                key={combo.combo_id}
                className="flex items-center justify-between gap-4 py-3 text-sm"
              >
                <p>
                  {combo.name} × {combo.quantity}
                </p>
                <p className="tabular-nums">{formatCurrency(Number(combo.subtotal))}</p>
              </div>
            ))}
          </div>
        </section>
      )}
      <section>
        <h3 className="mb-3 text-sm font-semibold">Payments</h3>
        {booking.payments.length === 0 ? (
          <p className="text-sm text-muted-foreground">No payments yet.</p>
        ) : (
          <div className="divide-y divide-border border-y border-border">
            {booking.payments.map((payment) => (
              <div
                key={payment.id}
                className="flex items-center justify-between gap-4 py-3 text-sm"
              >
                <div>
                  <p className="font-medium">
                    {payment.method}
                    {payment.channel ? ` · ${payment.channel}` : ""} · {payment.status}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatDateTime(payment.paid_at ?? payment.created_at)}
                    {payment.transaction_id ? ` · ${payment.transaction_id}` : ""}
                    {payment.receipt_no ? ` · Receipt ${payment.receipt_no}` : ""}
                  </p>
                </div>
                <p className="tabular-nums">{formatCurrency(Number(payment.amount))}</p>
              </div>
            ))}
          </div>
        )}
      </section>
      <section>
        <h3 className="mb-2 text-sm font-semibold">Invoice</h3>
        {booking.invoice ? (
          <div className="space-y-0.5 text-sm">
            <p className="font-medium">
              {booking.invoice.tax_code
                ? `${booking.invoice.company_name ?? "Company"} · Tax code ${booking.invoice.tax_code}`
                : "Personal invoice"}
            </p>
            <p className="text-muted-foreground">{booking.invoice.billing_address}</p>
            <p className="text-muted-foreground">{booking.invoice.billing_email}</p>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            Not issued yet. Issue it from the ticket page once the booking is paid.
          </p>
        )}
      </section>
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
        <Button asChild size="sm" variant="outline" className="mt-2 w-full">
          <Link to="/booking/orders/$bookingId" params={{ bookingId: booking.id }}>
            Open ticket page
          </Link>
        </Button>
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
