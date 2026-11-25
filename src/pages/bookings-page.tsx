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
      sortBy: "createdAt",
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
            <SelectItem value="PAID">Paid</SelectItem>
            <SelectItem value="PENDING">Pending</SelectItem>
            <SelectItem value="CANCELLED">Cancelled</SelectItem>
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
          {query.data ? `${query.data.total} reservations` : ""}
        </p>
        <Button variant="ghost" size="sm" onClick={resetFilters}>
          <X className="mr-2 size-3.5" /> Clear filters
        </Button>
      </div>
      <AsyncDataView
        data={query.data?.data}
        isLoading={query.isLoading}
        error={query.error}
        onRetry={() => void query.refetch()}
        emptyTitle="No bookings found"
        emptyDescription="Reservations matching these filters will appear here."
      >
        {(rows) => (
          <div className="overflow-x-auto border-b border-border">
            <table className="w-full min-w-[760px] text-left">
              <thead>
                <tr className="border-y border-border text-xs uppercase text-muted-foreground">
                  <th className="py-3 font-medium">Booking</th>
                  <th className="py-3 font-medium">Created</th>
                  <th className="py-3 font-medium">Customer</th>
                  <th className="py-3 font-medium">Items</th>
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
                    <td className="py-4 font-mono text-sm font-semibold">{booking.bookingCode}</td>
                    <td className="py-4 text-sm text-muted-foreground">
                      {formatDateTime(booking.createdAt)}
                    </td>
                    <td className="py-4 font-mono text-xs text-muted-foreground">
                      {booking.userId}
                    </td>
                    <td className="py-4 text-sm">{booking.details?.length ?? 0}</td>
                    <td className="py-4 text-right text-sm font-medium tabular-nums">
                      {formatCurrency(booking.finalAmount)}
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
      {query.data && query.data.total > query.data.pageSize && (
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
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <p className="font-mono text-sm font-semibold">{booking.bookingCode}</p>
          <p className="mt-1 text-xs text-muted-foreground">{formatDateTime(booking.createdAt)}</p>
        </div>
        <StatusBadge status={booking.status as BookingStatus} />
      </div>
      <section>
        <h3 className="mb-3 text-sm font-semibold">Reserved items</h3>
        {booking.details?.length ? (
          <div className="divide-y divide-border border-y border-border">
            {booking.details.map((detail) => (
              <div key={detail.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                <div>
                  <p>
                    {detail.seatLabel || detail.comboName || "Booking item"}
                    {detail.quantity && detail.quantity > 1 ? ` × ${detail.quantity}` : ""}
                  </p>
                  {detail.comboName && detail.seatLabel && (
                    <p className="mt-1 text-xs text-muted-foreground">{detail.comboName}</p>
                  )}
                </div>
                <p className="tabular-nums">
                  {formatCurrency(detail.unitPrice * (detail.quantity ?? 1))}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <div className="border border-dashed border-border p-5 text-center text-sm text-muted-foreground">
            <TicketCheck className="mx-auto mb-2 size-5" />
            No booking items returned.
          </div>
        )}
      </section>
      <section className="space-y-2 border-t border-border pt-4 text-sm">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Subtotal</span>
          <span>{formatCurrency(booking.totalAmount)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Discount</span>
          <span>−{formatCurrency(booking.discountAmount)}</span>
        </div>
        <div className="flex justify-between border-t border-border pt-3 font-semibold">
          <span>Amount paid</span>
          <span>{formatCurrency(booking.finalAmount)}</span>
        </div>
      </section>
    </div>
  );
}
