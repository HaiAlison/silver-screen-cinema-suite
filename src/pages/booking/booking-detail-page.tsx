import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowLeft,
  Clock,
  CreditCard,
  MapPin,
  Popcorn,
  QrCode,
  Ticket,
  User,
} from "lucide-react";

import { BookingInvoiceSection } from "@/components/booking/booking-invoice";
import { BookingLayout } from "@/components/booking/booking-layout";
import { AgeRatingBadge, MoviePoster } from "@/components/booking/movie-poster";
import { QueryError } from "@/components/booking/query-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useBookingDetail } from "@/hooks/booking-flow-queries";
import {
  bookingStatusLabel,
  formatDateTimeVi,
  formatDuration,
  formatLongDate,
  formatTime,
  formatVnd,
  languageLabel,
  paymentMethodLabel,
} from "@/lib/booking-format";
import { cn } from "@/lib/utils";
import type { BookingDetailRecord, BookingPayment, BookingTicket } from "@/types/booking.types";

const statusTone: Record<string, string> = {
  pending: "border-amber-500/40 bg-amber-500/10 text-amber-400",
  confirmed: "border-emerald-500/40 bg-emerald-500/10 text-emerald-400",
  cancelled: "border-border bg-muted text-muted-foreground",
  expired: "border-border bg-muted text-muted-foreground",
  refunded: "border-sky-500/40 bg-sky-500/10 text-sky-400",
};

export function BookingStatusPill({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold",
        statusTone[status.toLowerCase()] ?? statusTone["cancelled"],
      )}
    >
      {bookingStatusLabel(status)}
    </span>
  );
}

export function BookingDetailPage({ bookingId }: { bookingId: string }) {
  const detail = useBookingDetail(bookingId);

  return (
    <BookingLayout>
      <Link
        to="/booking"
        className="mb-5 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Về danh sách phim
      </Link>

      {detail.isLoading ? (
        <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
          <Skeleton className="h-[420px] w-full" />
          <Skeleton className="h-80 w-full" />
        </div>
      ) : detail.error || !detail.data ? (
        <QueryError
          error={detail.error ?? new Error("Không tải được đơn đặt vé.")}
          onRetry={() => void detail.refetch()}
        />
      ) : (
        <BookingDetailView booking={detail.data} />
      )}
    </BookingLayout>
  );
}

function BookingDetailView({ booking }: { booking: BookingDetailRecord }) {
  const status = booking.status.toLowerCase();
  const activeTickets = booking.tickets.filter((ticket) => ticket.status !== "cancelled");
  const holdOpen =
    status === "pending" && booking.expire_at && Date.parse(booking.expire_at) > Date.now();

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <p className="text-xs uppercase tracking-widest text-muted-foreground">Mã đặt vé</p>
          <h1 className="mt-1 font-mono text-3xl font-bold tracking-widest">
            {booking.booking_code}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Đặt lúc {formatDateTimeVi(booking.booking_time)}
          </p>
        </div>
        <BookingStatusPill status={booking.status} />
      </header>

      <StatusNotice booking={booking} holdOpen={Boolean(holdOpen)} />

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-6">
          <section className="flex gap-5 rounded-md border border-border p-5">
            <MoviePoster
              title={booking.movie_title}
              src={booking.poster_url}
              className="w-28 shrink-0 sm:w-36"
            />
            <div className="min-w-0 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <AgeRatingBadge rating={booking.age_rating} />
                <h2 className="font-display text-2xl font-bold uppercase tracking-wide">
                  {booking.movie_title}
                </h2>
              </div>
              <p className="text-sm text-muted-foreground">
                {formatDuration(booking.duration_minutes)} · {languageLabel(booking.language)}
                {booking.subtitle_type ? ` · ${booking.subtitle_type}` : ""}
              </p>
              <dl className="space-y-2 text-sm">
                <InfoLine icon={<Clock className="size-4" />}>
                  <span className="font-semibold">
                    {formatTime(booking.show_time)} – {formatTime(booking.show_end_time)}
                  </span>
                  , {formatLongDate(booking.show_time)}
                </InfoLine>
                <InfoLine icon={<MapPin className="size-4" />}>
                  <span className="font-semibold">{booking.cinema_name}</span> · {booking.room_name}{" "}
                  ({booking.room_type.toUpperCase()})
                  {booking.cinema_address && (
                    <span className="block text-muted-foreground">{booking.cinema_address}</span>
                  )}
                </InfoLine>
                <InfoLine icon={<User className="size-4" />}>
                  {booking.customer_name}
                  <span className="block text-muted-foreground">
                    {booking.customer_email}
                    {booking.customer_phone ? ` · ${booking.customer_phone}` : ""}
                  </span>
                </InfoLine>
              </dl>
            </div>
          </section>

          <section>
            <h3 className="mb-3 flex items-center gap-2 font-semibold">
              <Ticket className="size-4" />
              Vé ({activeTickets.length})
            </h3>
            {booking.tickets.length === 0 ? (
              <p className="rounded-md border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                Đơn này chưa có vé nào.
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {booking.tickets.map((ticket) => (
                  <TicketStub key={ticket.id} ticket={ticket} showCode={status === "confirmed"} />
                ))}
              </div>
            )}
          </section>

          {booking.combos.length > 0 && (
            <section>
              <h3 className="mb-3 flex items-center gap-2 font-semibold">
                <Popcorn className="size-4" />
                Bắp nước
              </h3>
              <ul className="divide-y divide-border rounded-md border border-border">
                {booking.combos.map((combo) => (
                  <li
                    key={combo.combo_id}
                    className="flex items-center justify-between gap-4 p-4 text-sm"
                  >
                    <div>
                      <p className="font-medium">{combo.name}</p>
                      <p className="text-muted-foreground">
                        {combo.quantity} × {formatVnd(combo.unit_price)}
                      </p>
                    </div>
                    <p className="font-medium tabular-nums">{formatVnd(combo.subtotal)}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="space-y-6">
          <section className="rounded-md border border-border p-5">
            <h3 className="mb-3 font-semibold">Thanh toán</h3>
            <dl className="space-y-2 text-sm">
              <AmountRow label="Tiền vé" value={formatVnd(booking.ticket_total)} />
              <AmountRow label="Bắp nước" value={formatVnd(booking.combo_total)} />
              {Number(booking.discount_amount) > 0 && (
                <AmountRow
                  label={
                    booking.promotion_code ? `Khuyến mãi (${booking.promotion_code})` : "Khuyến mãi"
                  }
                  value={`−${formatVnd(booking.discount_amount)}`}
                />
              )}
              {booking.points_used > 0 && (
                <AmountRow label="Điểm đã dùng" value={String(booking.points_used)} />
              )}
              <div className="flex justify-between border-t border-border pt-3 text-base font-semibold">
                <dt>Tổng cộng</dt>
                <dd className="tabular-nums">{formatVnd(booking.final_amount)}</dd>
              </div>
              {status === "confirmed" && booking.points_earned > 0 && (
                <AmountRow label="Điểm tích lũy" value={`+${booking.points_earned}`} />
              )}
              {booking.confirmed_at && (
                <AmountRow label="Xác nhận lúc" value={formatDateTimeVi(booking.confirmed_at)} />
              )}
            </dl>
          </section>

          <section className="rounded-md border border-border p-5">
            <h3 className="mb-3 flex items-center gap-2 font-semibold">
              <CreditCard className="size-4" />
              Lịch sử giao dịch
            </h3>
            {booking.payments.length === 0 ? (
              <p className="text-sm text-muted-foreground">Chưa có giao dịch nào.</p>
            ) : (
              <ul className="space-y-3">
                {booking.payments.map((payment) => (
                  <PaymentLine key={payment.id} payment={payment} />
                ))}
              </ul>
            )}
          </section>

          <BookingInvoiceSection booking={booking} />
        </aside>
      </div>
    </div>
  );
}

function StatusNotice({ booking, holdOpen }: { booking: BookingDetailRecord; holdOpen: boolean }) {
  const status = booking.status.toLowerCase();
  if (status === "pending" && holdOpen) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-amber-500/40 bg-amber-500/10 p-4 text-sm">
        <p className="flex items-center gap-2">
          <Clock className="size-4 shrink-0" />
          Ghế đang được giữ đến {formatDateTimeVi(booking.expire_at)}. Thanh toán trước thời điểm
          này để hoàn tất đơn.
        </p>
        <Button asChild size="sm">
          <Link to="/booking/showtimes/$showtimeId" params={{ showtimeId: booking.showtime_id }}>
            Tiếp tục đặt vé
          </Link>
        </Button>
      </div>
    );
  }
  if (status === "pending" || status === "expired") {
    return (
      <p className="flex items-center gap-2 rounded-md border border-border bg-muted/40 p-4 text-sm text-muted-foreground">
        <AlertTriangle className="size-4 shrink-0" />
        Đơn đã hết thời gian giữ ghế nên ghế đã được nhả cho khách khác.
      </p>
    );
  }
  if (status === "cancelled") {
    return (
      <p className="flex items-center gap-2 rounded-md border border-border bg-muted/40 p-4 text-sm text-muted-foreground">
        <AlertTriangle className="size-4 shrink-0" />
        Đơn đã bị hủy, vé trong đơn không còn hiệu lực.
      </p>
    );
  }
  if (status === "confirmed") {
    return (
      <p className="flex items-center gap-2 rounded-md border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm">
        <QrCode className="size-4 shrink-0" />
        Xuất trình mã vé bên dưới tại cửa soát vé. Vé đã thanh toán không thể hủy hoặc hoàn tiền.
      </p>
    );
  }
  return null;
}

function TicketStub({ ticket, showCode }: { ticket: BookingTicket; showCode: boolean }) {
  const cancelled = ticket.status === "cancelled";
  return (
    <div
      className={cn(
        "flex overflow-hidden rounded-md border border-border",
        cancelled && "opacity-50",
      )}
    >
      <div className="flex w-20 shrink-0 flex-col items-center justify-center bg-primary/10 p-3">
        <span className="text-[10px] uppercase tracking-widest text-muted-foreground">Ghế</span>
        <span className={cn("font-display text-3xl font-bold", cancelled && "line-through")}>
          {ticket.seat_label}
        </span>
      </div>
      <div className="min-w-0 flex-1 space-y-1 border-l border-dashed border-border p-3 text-sm">
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted-foreground">
            Vé #{ticket.ticket_no ?? "—"}
            {ticket.seat_type ? ` · ${ticket.seat_type.toUpperCase()}` : ""}
          </span>
          <span className="font-medium tabular-nums">{formatVnd(ticket.price)}</span>
        </div>
        {cancelled ? (
          <p className="text-xs text-muted-foreground">Vé đã bị hủy</p>
        ) : showCode && ticket.qrcode ? (
          <p className="flex items-center gap-1.5 truncate font-mono text-xs">
            <QrCode className="size-3.5 shrink-0" />
            {ticket.qrcode}
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">Mã vé hiện sau khi thanh toán</p>
        )}
        {ticket.status === "used" && <p className="text-xs text-muted-foreground">Đã soát vé</p>}
      </div>
    </div>
  );
}

const paymentTone: Record<string, string> = {
  success: "text-emerald-400",
  pending: "text-amber-400",
  failed: "text-destructive",
  refunded: "text-sky-400",
};

const paymentStatusNames: Record<string, string> = {
  success: "Thành công",
  pending: "Đang xử lý",
  failed: "Thất bại",
  refunded: "Đã hoàn",
};

function PaymentLine({ payment }: { payment: BookingPayment }) {
  const reference =
    payment.channel === "offline"
      ? payment.receipt_no && `Biên lai ${payment.receipt_no}`
      : payment.transaction_id;
  return (
    <li className="text-sm">
      <div className="flex items-center justify-between gap-3">
        <span className="font-medium">{paymentMethodLabel(payment.method)}</span>
        <span className="font-medium tabular-nums">{formatVnd(payment.amount)}</span>
      </div>
      <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
        <span className="truncate">
          {formatDateTimeVi(payment.paid_at ?? payment.created_at)}
          {reference ? ` · ${reference}` : ""}
        </span>
        <span className={cn("shrink-0 font-semibold", paymentTone[payment.status])}>
          {paymentStatusNames[payment.status] ?? payment.status}
        </span>
      </div>
    </li>
  );
}

function InfoLine({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <div className="flex gap-2">
      <dt className="mt-0.5 shrink-0 text-muted-foreground">{icon}</dt>
      <dd className="min-w-0">{children}</dd>
    </div>
  );
}

function AmountRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right tabular-nums">{value}</dd>
    </div>
  );
}
