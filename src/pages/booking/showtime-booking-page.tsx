import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  LogIn,
  Search,
  ShieldAlert,
  Ticket,
  TicketPercent,
  Timer,
} from "lucide-react";
import { toast } from "sonner";

import { BookingLayout, useStoredUser } from "@/components/booking/booking-layout";
import { ComboPicker } from "@/components/booking/combo-picker";
import { AgeRatingBadge } from "@/components/booking/movie-poster";
import { EmptyState, QueryError } from "@/components/booking/query-state";
import { SeatMap } from "@/components/booking/seat-map";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useCatalogCombos,
  useApplyPromotion,
  useAvailablePromotions,
  useCheckout,
  useCustomerSearch,
  usePrepareCheckout,
  useHoldSeats,
  useReleaseHold,
  useShowtimeSeats,
} from "@/hooks/booking-flow-queries";
import {
  describePromotionConditions,
  formatLongDate,
  formatTime,
  formatVnd,
  languageLabel,
  paymentMethodLabel,
} from "@/lib/booking-format";
import { clearStoredHold, loadStoredHold, saveStoredHold } from "@/lib/hold-storage";
import {
  HOLD_MINUTES,
  MAX_SEATS_PER_BOOKING,
  isSweetbox,
  minimumAge,
  validateSeatSelection,
} from "@/lib/seat-rules";
import { cn } from "@/lib/utils";
import { authService } from "@/services/auth.service";
import { CheckoutError, bookingFlowService } from "@/services/booking-flow.service";
import type { Booking } from "@/types/booking.types";
import type {
  AvailablePromotion,
  CatalogCombo,
  CustomerAccount,
  PaymentMethod,
  ShowtimeSeat,
  ShowtimeSeatInfo,
} from "@/types/booking-flow.types";
import type { SystemUser } from "@/types";

type Step = "seats" | "combos" | "checkout" | "done";

/** A pending booking that currently holds the selected seats (báo cáo 3.4). */
interface SeatHold {
  booking: Booking;
  /** Hold deadline: the server's expire_at, never later than HOLD_MINUTES after we got it. */
  deadline: number;
}

const steps: Array<{ value: Exclude<Step, "done">; label: string }> = [
  { value: "seats", label: "Chọn ghế" },
  { value: "combos", label: "Bắp nước" },
  { value: "checkout", label: "Thanh toán" },
];

const paymentMethods: Array<{ value: PaymentMethod; label: string }> = [
  { value: "momo", label: "Ví MoMo" },
  { value: "zalopay", label: "ZaloPay" },
  { value: "vnpay", label: "VNPAY" },
  { value: "shopeepay", label: "ShopeePay" },
  { value: "credit_card", label: "Thẻ tín dụng" },
  { value: "banking", label: "Chuyển khoản" },
  { value: "cash", label: "Tiền mặt tại quầy" },
];

function isStaffUser(user: SystemUser | null): boolean {
  return Boolean(user && String(user.role).toLowerCase() !== "customer");
}

export function ShowtimeBookingPage({ showtimeId }: { showtimeId: string }) {
  const user = useStoredUser();
  const isStaff = isStaffUser(user);
  const seatMap = useShowtimeSeats(showtimeId);
  const combos = useCatalogCombos();
  const holdSeats = useHoldSeats(showtimeId);
  const releaseHold = useReleaseHold(showtimeId);

  const [step, setStep] = useState<Step>("seats");
  const [selectedSeats, setSelectedSeats] = useState<ShowtimeSeat[]>([]);
  const [comboQuantities, setComboQuantities] = useState<Record<string, number>>({});
  const [bookerMode, setBookerMode] = useState<"self" | "customer">("self");
  const [customer, setCustomer] = useState<CustomerAccount | null>(null);
  const [hold, setHold] = useState<SeatHold | null>(null);
  const [confirmed, setConfirmed] = useState<Booking | null>(null);

  const selectedIds = useMemo(() => new Set(selectedSeats.map((seat) => seat.id)), [selectedSeats]);

  // Release a hold that is still open when the customer navigates elsewhere in the app.
  // A browser refresh does not run this cleanup: the hold stays in localStorage and is resumed.
  const holdRef = useRef<SeatHold | null>(null);
  holdRef.current = hold;
  useEffect(
    () => () => {
      const open = holdRef.current;
      if (!open) return;
      clearStoredHold(showtimeId);
      void bookingFlowService.releaseHold(open.booking.id).catch(() => undefined);
    },
    [showtimeId],
  );

  // Resume a hold saved before a refresh, if its booking is still pending and not expired.
  const [restoring, setRestoring] = useState(true);
  const restoreStartedRef = useRef(false);
  useEffect(() => {
    if (restoreStartedRef.current || !seatMap.data) return;
    const stored = loadStoredHold(showtimeId);
    if (!stored) {
      setRestoring(false);
      return;
    }
    restoreStartedRef.current = true;
    const currentUser = authService.getStoredUser();
    if (!currentUser || stored.ownerId !== currentUser.id) {
      clearStoredHold(showtimeId);
      setRestoring(false);
      return;
    }
    const seats = seatMap.data.seats;
    void (async () => {
      try {
        const booking = await bookingFlowService.findBookingByCode(stored.bookingCode);
        const serverDeadline = booking?.expire_at ? Date.parse(booking.expire_at) : Number.NaN;
        const deadline = Number.isFinite(serverDeadline)
          ? Math.min(serverDeadline, stored.deadline)
          : stored.deadline;
        if (!booking || booking.status !== "pending" || deadline <= Date.now()) {
          clearStoredHold(showtimeId);
          if (booking?.status === "confirmed") {
            toast.info(`Đơn ${booking.booking_code} đã được thanh toán trước đó.`);
          } else {
            toast.warning("Phiên giữ ghế trước đã hết hạn. Vui lòng chọn lại ghế.");
          }
          return;
        }
        const byId = new Map(seats.map((seat) => [seat.id, seat]));
        setSelectedSeats(
          stored.seatIds.map((id) => byId.get(id)).filter((seat): seat is ShowtimeSeat => !!seat),
        );
        setComboQuantities(stored.comboQuantities);
        setHold({ booking, deadline });
        setStep(stored.step);
        toast.success(`Đã khôi phục đơn ${booking.booking_code} đang giữ ghế.`);
      } catch {
        // Keep the stored hold: the API may just be unreachable for now.
        toast.error("Không tải lại được đơn đang giữ ghế. Vui lòng tải lại trang.");
      } finally {
        setRestoring(false);
      }
    })();
  }, [seatMap.data, showtimeId]);

  // Save the open hold so a refresh can resume it.
  useEffect(() => {
    if (!hold || !user || (step !== "combos" && step !== "checkout")) return;
    saveStoredHold(showtimeId, {
      ownerId: user.id,
      bookingId: hold.booking.id,
      bookingCode: hold.booking.booking_code,
      deadline: hold.deadline,
      seatIds: selectedSeats.map((seat) => seat.id),
      comboQuantities,
      step,
    });
  }, [hold, user, step, selectedSeats, comboQuantities, showtimeId]);

  // While choosing seats (nothing held yet), drop seats someone else took after this page
  // loaded. Skipped once the booking is paid: the refetched map then shows our own seats as
  // booked, which is not someone else taking them.
  useEffect(() => {
    if (!seatMap.data || hold || step !== "seats") return;
    const booked = new Set(seatMap.data.seats.filter((s) => s.is_booked).map((s) => s.id));
    setSelectedSeats((current) => {
      const next = current.filter((seat) => !booked.has(seat.id));
      if (next.length === current.length) return current;
      toast.warning("Một số ghế bạn chọn vừa được người khác giữ hoặc mua và đã được bỏ chọn.");
      return next;
    });
  }, [seatMap.data, hold, step]);

  const toggleSeat = (seat: ShowtimeSeat) => {
    setSelectedSeats((current) => {
      if (current.some((item) => item.id === seat.id)) {
        return current.filter((item) => item.id !== seat.id);
      }
      if (current.length >= MAX_SEATS_PER_BOOKING) {
        toast.error(`Mỗi đơn chỉ được đặt tối đa ${MAX_SEATS_PER_BOOKING} ghế.`);
        return current;
      }
      return [...current, seat];
    });
  };

  const selectionError = useMemo(
    () =>
      seatMap.data && selectedIds.size > 0
        ? validateSeatSelection(seatMap.data.seats, selectedIds)
        : null,
    [seatMap.data, selectedIds],
  );

  const bookerId = isStaff && bookerMode === "customer" ? customer?.id : user?.id;

  const requestHold = async () => {
    if (!seatMap.data || !bookerId) return;
    const error = validateSeatSelection(seatMap.data.seats, selectedIds);
    if (error) {
      toast.error(error);
      return;
    }
    try {
      const booking = await holdSeats.mutateAsync({
        userId: bookerId,
        showtimeId,
        seatIds: selectedSeats.map((seat) => seat.id),
      });
      const serverDeadline = booking.expire_at ? Date.parse(booking.expire_at) : Number.NaN;
      const localDeadline = Date.now() + HOLD_MINUTES * 60_000;
      setHold({
        booking,
        deadline: Number.isFinite(serverDeadline)
          ? Math.min(serverDeadline, localDeadline)
          : localDeadline,
      });
      setStep("combos");
      toast.success(`Đã giữ ${selectedSeats.length} ghế trong ${HOLD_MINUTES} phút.`);
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  /**
   * Gives the seats back (going back to the seat map, or the hold ran out). The seat map is
   * reloaded before the hold is cleared, otherwise the stale map would still show our own
   * held seats as taken and deselect them.
   */
  const { mutateAsync: releaseHoldAsync } = releaseHold;
  const { refetch: refetchSeats } = seatMap;
  const dropHold = useCallback(
    async (reason: "back" | "expired") => {
      const current = holdRef.current;
      if (reason === "expired") {
        toast.error(
          `Hết ${HOLD_MINUTES} phút giữ ghế. Ghế đã được nhả cho khách khác, vui lòng chọn lại.`,
        );
      }
      clearStoredHold(showtimeId);
      if (current) await releaseHoldAsync(current.booking.id).catch(() => undefined);
      await refetchSeats();
      setHold(null);
      setStep("seats");
    },
    [releaseHoldAsync, refetchSeats, showtimeId],
  );

  const prepareCheckout = usePrepareCheckout();

  /** Puts the chosen combos on the held booking (and re-prices its promotion) before paying. */
  const goToCheckout = async () => {
    const current = holdRef.current;
    if (!current) return;
    try {
      const result = await prepareCheckout.mutateAsync({
        booking: current.booking,
        selection: Object.entries(comboQuantities).map(([comboId, quantity]) => ({
          comboId,
          quantity,
        })),
      });
      setHold({ ...current, booking: result.booking });
      if (result.promotionDropped) {
        toast.warning(`Đã gỡ khuyến mãi vì đơn không còn đủ điều kiện: ${result.promotionDropped}`);
      }
      setStep("checkout");
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const selectedCombos = useMemo(
    () =>
      (combos.data ?? [])
        .map((combo) => ({ combo, quantity: comboQuantities[combo.id] ?? 0 }))
        .filter((item) => item.quantity > 0),
    [combos.data, comboQuantities],
  );

  const estimatedTickets = selectedSeats.reduce((sum, seat) => sum + Number(seat.price), 0);
  const ticketTotal = hold ? Number(hold.booking.ticket_total) : estimatedTickets;
  const comboTotal = selectedCombos.reduce(
    (sum, item) => sum + Number(item.combo.unit_price) * item.quantity,
    0,
  );

  if (seatMap.isLoading || (restoring && !seatMap.error)) {
    return (
      <BookingLayout>
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <Skeleton className="h-[480px] w-full" />
          <Skeleton className="h-80 w-full" />
        </div>
      </BookingLayout>
    );
  }

  if (seatMap.error || !seatMap.data) {
    return (
      <BookingLayout>
        <QueryError
          error={seatMap.error ?? new Error("Không tải được suất chiếu.")}
          onRetry={() => void seatMap.refetch()}
        />
      </BookingLayout>
    );
  }

  const showtime = seatMap.data.showtime;
  // 3.1 – sale is only open while now <= start_time and the showtime is still sellable.
  const started = new Date(showtime.start_time).getTime() <= Date.now();
  const unavailable =
    !hold && (started || ["ended", "cancelled", "full"].includes(showtime.status));

  if (step === "done" && confirmed) {
    return (
      <BookingLayout>
        <BookingSuccess booking={confirmed} showtime={showtime} />
      </BookingLayout>
    );
  }

  const seatAction = !user ? (
    <Button asChild className="w-full">
      <Link to="/login">
        <LogIn className="mr-2 size-4" />
        Đăng nhập để giữ ghế
      </Link>
    </Button>
  ) : (
    <Button
      className="w-full"
      disabled={
        selectedSeats.length === 0 || Boolean(selectionError) || !bookerId || holdSeats.isPending
      }
      onClick={() => void requestHold()}
    >
      {holdSeats.isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
      {holdSeats.isPending ? "Đang giữ ghế…" : "Giữ ghế & tiếp tục"}
    </Button>
  );

  return (
    <BookingLayout>
      <Link
        to="/booking/movies/$movieId"
        params={{ movieId: showtime.movie_id }}
        className="mb-5 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Đổi suất chiếu
      </Link>

      <StepIndicator current={step} />

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-4">
          {unavailable ? (
            <EmptyState
              title="Suất chiếu không còn mở bán"
              description="Suất chiếu này đã bắt đầu, kết thúc, bị hủy hoặc đã hết vé. Vui lòng chọn suất khác."
            />
          ) : step === "seats" ? (
            <>
              <section className="rounded-md border border-border p-4 sm:p-6">
                <SeatMap
                  seats={seatMap.data.seats}
                  selectedIds={selectedIds}
                  onToggle={toggleSeat}
                />
              </section>
              <SeatRulesNote error={selectionError} />
              {isStaff && user && (
                <BookerPanel
                  user={user}
                  mode={bookerMode}
                  onModeChange={setBookerMode}
                  customer={customer}
                  onCustomerChange={setCustomer}
                />
              )}
            </>
          ) : step === "combos" ? (
            <ComboStep
              combos={combos.data}
              isLoading={combos.isLoading}
              error={combos.error}
              onRetry={() => void combos.refetch()}
              quantities={comboQuantities}
              onChange={(comboId, quantity) =>
                setComboQuantities((current) => ({ ...current, [comboId]: quantity }))
              }
            />
          ) : hold ? (
            <CheckoutStep
              showtimeId={showtimeId}
              hold={hold}
              onHoldChange={setHold}
              onBack={() => setStep("combos")}
              onConfirmed={(booking) => {
                clearStoredHold(showtimeId);
                setHold(null);
                setConfirmed(booking);
                setStep("done");
              }}
            />
          ) : null}
        </div>

        <OrderSummary
          showtime={showtime}
          seats={selectedSeats}
          combos={selectedCombos}
          ticketTotal={ticketTotal}
          comboTotal={comboTotal}
          hold={hold}
          priced={step === "checkout" && hold ? hold.booking : null}
          onHoldExpired={() => void dropHold("expired")}
          action={
            unavailable ? null : step === "seats" ? (
              seatAction
            ) : step === "combos" ? (
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  disabled={releaseHold.isPending}
                  onClick={() => void dropHold("back")}
                >
                  Chọn lại ghế
                </Button>
                <Button
                  className="flex-1"
                  disabled={prepareCheckout.isPending}
                  onClick={() => void goToCheckout()}
                >
                  {prepareCheckout.isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
                  Tiếp tục
                </Button>
              </div>
            ) : null
          }
        />
      </div>
    </BookingLayout>
  );
}

function StepIndicator({ current }: { current: Step }) {
  const currentIndex = steps.findIndex((item) => item.value === current);
  return (
    <ol className="flex items-center gap-2 text-sm">
      {steps.map((item, index) => (
        <li key={item.value} className="flex items-center gap-2">
          <span
            className={cn(
              "flex size-7 items-center justify-center rounded-full border text-xs font-bold",
              index < currentIndex && "border-primary bg-primary/15 text-primary",
              index === currentIndex && "border-primary bg-primary text-primary-foreground",
              index > currentIndex && "border-border text-muted-foreground",
            )}
          >
            {index + 1}
          </span>
          <span className={cn(index === currentIndex ? "font-semibold" : "text-muted-foreground")}>
            {item.label}
          </span>
          {index < steps.length - 1 && <span className="mx-2 h-px w-6 bg-border sm:w-12" />}
        </li>
      ))}
    </ol>
  );
}

function SeatRulesNote({ error }: { error: string | null }) {
  return (
    <div
      className={cn(
        "rounded-md border p-4 text-sm",
        error ? "border-destructive/40 bg-destructive/10" : "border-border",
      )}
      role={error ? "alert" : undefined}
    >
      {error ? (
        <p className="flex items-start gap-2">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" />
          {error}
        </p>
      ) : (
        <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
          <li>Tối đa {MAX_SEATS_PER_BOOKING} ghế mỗi đơn.</li>
          <li>Không để trống đúng 1 ghế lẻ giữa các ghế hoặc sát lối đi.</li>
          <li>Ghế Sweetbox là ghế đôi, phải chọn theo cặp.</li>
          <li>
            Ghế được giữ {HOLD_MINUTES} phút kể từ khi bấm “Giữ ghế”; quá hạn chưa thanh toán ghế sẽ
            được nhả.
          </li>
        </ul>
      )}
    </div>
  );
}

function BookerPanel({
  user,
  mode,
  onModeChange,
  customer,
  onCustomerChange,
}: {
  user: SystemUser;
  mode: "self" | "customer";
  onModeChange: (mode: "self" | "customer") => void;
  customer: CustomerAccount | null;
  onCustomerChange: (customer: CustomerAccount | null) => void;
}) {
  return (
    <section className="rounded-md border border-border p-5">
      <h2 className="font-semibold">Người đặt vé</h2>
      <div className="mt-3 grid gap-2 sm:grid-cols-2" role="radiogroup">
        <ChoiceCard
          checked={mode === "self"}
          onSelect={() => onModeChange("self")}
          title="Tài khoản của tôi"
          description={`${user.name} · ${user.email}`}
        />
        <ChoiceCard
          checked={mode === "customer"}
          onSelect={() => onModeChange("customer")}
          title="Đặt cho khách hàng"
          description="Bán vé tại quầy cho khách đã có tài khoản"
        />
      </div>
      {mode === "customer" && <CustomerSearch selected={customer} onSelect={onCustomerChange} />}
    </section>
  );
}

function ComboStep({
  combos,
  isLoading,
  error,
  onRetry,
  quantities,
  onChange,
}: {
  combos: CatalogCombo[] | undefined;
  isLoading: boolean;
  error: Error | null;
  onRetry: () => void;
  quantities: Record<string, number>;
  onChange: (comboId: string, quantity: number) => void;
}) {
  return (
    <section>
      <h2 className="mb-1 font-display text-2xl font-semibold uppercase tracking-wide">
        Combo bắp nước
      </h2>
      <p className="mb-4 text-sm text-muted-foreground">
        Không bắt buộc. Combo được gắn vào đơn khi bạn thanh toán.
      </p>
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : error ? (
        <QueryError error={error} onRetry={onRetry} />
      ) : !combos?.length ? (
        <EmptyState title="Chưa có combo" description="Hiện chưa có combo nào đang bán." />
      ) : (
        <ComboPicker combos={combos} quantities={quantities} onChange={onChange} />
      )}
    </section>
  );
}

function CheckoutStep({
  showtimeId,
  hold,
  onHoldChange,
  onBack,
  onConfirmed,
}: {
  showtimeId: string;
  hold: SeatHold;
  onHoldChange: (hold: SeatHold) => void;
  onBack: () => void;
  onConfirmed: (booking: Booking) => void;
}) {
  const [method, setMethod] = useState<PaymentMethod>("momo");
  const checkout = useCheckout(showtimeId);
  const [failure, setFailure] = useState<string | null>(null);
  const promotions = useAvailablePromotions(hold.booking);
  const appliedPromotion = promotions.data?.find((promo) => promo.is_applied) ?? null;
  // A promotion limited to some payment methods (e.g. MOMO30K) is re-checked by the database
  // when the payment is confirmed, so only offer the methods it accepts.
  const allowedMethods = appliedPromotion?.conditions?.payment_methods ?? null;
  const isAllowed = useCallback(
    (value: PaymentMethod) => !allowedMethods || allowedMethods.includes(value),
    [allowedMethods],
  );

  useEffect(() => {
    if (isAllowed(method)) return;
    const fallback = paymentMethods.find((item) => isAllowed(item.value));
    if (fallback) setMethod(fallback.value);
  }, [isAllowed, method]);

  const pay = async () => {
    setFailure(null);
    try {
      const result = await checkout.mutateAsync({
        booking: hold.booking,
        method,
      });
      toast.success(`Đặt vé thành công · ${result.booking.booking_code}`);
      onConfirmed(result.booking);
    } catch (error) {
      if (error instanceof CheckoutError) {
        onHoldChange({ ...hold, booking: error.booking });
      }
      setFailure((error as Error).message);
      toast.error((error as Error).message);
    }
  };

  return (
    <section className="space-y-6">
      <PromotionPicker
        booking={hold.booking}
        disabled={checkout.isPending}
        onBookingChange={(booking) => onHoldChange({ ...hold, booking })}
      />

      <div className="rounded-md border border-border p-5">
        <h2 className="font-semibold">Phương thức thanh toán</h2>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3" role="radiogroup">
          {paymentMethods.map((item) => {
            const allowed = isAllowed(item.value);
            return (
              <ChoiceCard
                key={item.value}
                checked={method === item.value}
                onSelect={() => setMethod(item.value)}
                title={item.label}
                disabled={!allowed}
                {...(!allowed && appliedPromotion
                  ? {
                      description: `Không áp dụng với mã ${appliedPromotion.code ?? appliedPromotion.name}`,
                    }
                  : {})}
              />
            );
          })}
        </div>
        {allowedMethods && appliedPromotion && (
          <p className="mt-3 text-xs text-muted-foreground">
            Mã {appliedPromotion.code ?? appliedPromotion.name} chỉ áp dụng khi thanh toán qua{" "}
            {allowedMethods.map(paymentMethodLabel).join(", ")}. Gỡ mã để chọn phương thức khác.
          </p>
        )}
      </div>

      <p className="flex items-start gap-2 rounded-md border border-border p-4 text-sm text-muted-foreground">
        <ShieldAlert className="mt-0.5 size-4 shrink-0" />
        Vé đã thanh toán thành công không thể hủy hoặc hoàn tiền. Số tiền thanh toán do hệ thống
        tính từ giá ghế, combo, khuyến mãi và điểm sử dụng.
      </p>

      {failure && (
        <div
          role="alert"
          className="rounded-md border border-amber-500/40 bg-amber-500/10 p-4 text-sm"
        >
          Thanh toán chưa thành công: {failure}. Đơn{" "}
          <span className="font-mono font-semibold">{hold.booking.booking_code}</span> vẫn đang giữ
          ghế, bạn có thể thử lại trước khi hết giờ.
        </div>
      )}

      <div className="flex gap-2">
        <Button variant="outline" disabled={checkout.isPending} onClick={onBack}>
          Quay lại
        </Button>
        <Button
          className="flex-1"
          disabled={checkout.isPending || !isAllowed(method)}
          onClick={() => void pay()}
        >
          {checkout.isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
          {checkout.isPending ? "Đang thanh toán…" : failure ? "Thanh toán lại" : "Thanh toán"}
        </Button>
      </div>
    </section>
  );
}

function describePromotion(promo: AvailablePromotion): string {
  if (promo.discount_type === "percentage") {
    const cap = promo.max_discount ? `, tối đa ${formatVnd(promo.max_discount)}` : "";
    return `Giảm ${Number(promo.percentage)}%${cap}`;
  }
  if (promo.discount_type === "fixed_amount") return `Giảm ${formatVnd(promo.fixed_discount)}`;
  if (promo.discount_type === "free_combo") {
    const names = promo.free_combos.map((combo) => combo.name).join(", ");
    return `Tặng ${promo.free_quantity ?? 1} combo${names ? `: ${names}` : ""}`;
  }
  return promo.name;
}

/**
 * Promotion step (báo cáo 3.6). The list and estimates come from the database; applying goes
 * through sp_update_booking, which re-checks everything and sets the real discount.
 */
function PromotionPicker({
  booking,
  disabled,
  onBookingChange,
}: {
  booking: Booking;
  disabled: boolean;
  onBookingChange: (booking: Booking) => void;
}) {
  const promotions = useAvailablePromotions(booking);
  const apply = useApplyPromotion();
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const busy = disabled || apply.isPending;

  const run = async (promotionId: string | null) => {
    setCodeError(null);
    try {
      const updated = await apply.mutateAsync({ booking, promotionId });
      onBookingChange(updated);
      if (promotionId) {
        toast.success(`Đã áp dụng khuyến mãi, giảm ${formatVnd(updated.discount_amount)}.`);
        setCode("");
      } else {
        toast.success("Đã gỡ khuyến mãi.");
      }
    } catch (error) {
      const message = (error as Error).message;
      if (promotionId) setCodeError(message);
      toast.error(message);
    }
  };

  const applyCode = () => {
    const wanted = code.trim().toUpperCase();
    if (!wanted) return;
    const match = promotions.data?.find((promo) => promo.code?.toUpperCase() === wanted);
    if (!match) {
      setCodeError(`Mã "${wanted}" không tồn tại hoặc đã hết hiệu lực.`);
      return;
    }
    void run(match.id);
  };

  const sorted = useMemo(
    () =>
      [...(promotions.data ?? [])].sort(
        (a, b) =>
          Number(b.is_applied) - Number(a.is_applied) ||
          Number(Boolean(b.eligible)) - Number(Boolean(a.eligible)) ||
          Number(b.estimated_discount ?? 0) - Number(a.estimated_discount ?? 0),
      ),
    [promotions.data],
  );

  return (
    <div className="rounded-md border border-border p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-semibold">
          <TicketPercent className="size-4" />
          Khuyến mãi
        </h2>
        {booking.promotion_id && (
          <Button size="sm" variant="ghost" disabled={busy} onClick={() => void run(null)}>
            Gỡ mã
          </Button>
        )}
      </div>

      <form
        className="mt-3 flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          applyCode();
        }}
      >
        <Input
          value={code}
          onChange={(event) => {
            setCode(event.target.value);
            setCodeError(null);
          }}
          placeholder="Nhập mã khuyến mãi"
          aria-label="Mã khuyến mãi"
          className="font-mono uppercase"
        />
        <Button type="submit" variant="outline" disabled={busy || !code.trim()}>
          Áp dụng
        </Button>
      </form>
      {codeError && <p className="mt-2 text-sm text-destructive">{codeError}</p>}

      <p className="mt-4 text-xs text-muted-foreground">
        Mỗi đơn dùng một mã. Số tiền giảm do hệ thống tính theo tổng vé và combo hiện tại.
      </p>
      {promotions.isLoading ? (
        <div className="mt-3 space-y-2">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      ) : promotions.error ? (
        <p className="mt-3 text-sm text-destructive">{promotions.error.message}</p>
      ) : sorted.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">Hiện không có chương trình nào.</p>
      ) : (
        <ul className="mt-3 max-h-80 space-y-2 overflow-y-auto pr-1">
          {sorted.map((promo) => {
            const usable = promo.is_applied || promo.eligible;
            return (
              <li
                key={promo.id}
                className={cn(
                  "flex items-center gap-3 rounded-md border p-3 text-sm",
                  promo.is_applied ? "border-primary bg-primary/5" : "border-border",
                  !usable && "opacity-60",
                )}
              >
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{promo.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {promo.code && <span className="mr-1 font-mono">{promo.code} ·</span>}
                    {describePromotion(promo)}
                  </p>
                  {promo.conditions && describePromotionConditions(promo.conditions).length > 0 && (
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Điều kiện: {describePromotionConditions(promo.conditions).join(" · ")}
                    </p>
                  )}
                  {promo.ineligible_reason ? (
                    <p className="mt-0.5 text-xs text-amber-400">{promo.ineligible_reason}</p>
                  ) : (
                    Number(promo.estimated_discount) > 0 && (
                      <p className="mt-0.5 text-xs text-emerald-400">
                        Giảm {formatVnd(promo.estimated_discount)} cho đơn này
                      </p>
                    )
                  )}
                </div>
                {promo.is_applied ? (
                  <span className="shrink-0 text-xs font-semibold text-primary">Đang áp dụng</span>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy || !usable}
                    onClick={() => void run(promo.id)}
                  >
                    {booking.promotion_id ? "Đổi" : "Áp dụng"}
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function ChoiceCard({
  checked,
  onSelect,
  title,
  description,
  disabled = false,
}: {
  checked: boolean;
  onSelect: () => void;
  title: string;
  description?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      aria-disabled={disabled}
      disabled={disabled}
      onClick={onSelect}
      className={cn(
        "rounded-md border px-4 py-3 text-left transition-colors",
        checked ? "border-primary bg-primary/10" : "border-border hover:border-foreground/40",
        disabled && "cursor-not-allowed opacity-50 hover:border-border",
      )}
    >
      <span className="block text-sm font-semibold">{title}</span>
      {description && (
        <span className="mt-0.5 block text-xs text-muted-foreground">{description}</span>
      )}
    </button>
  );
}

function CustomerSearch({
  selected,
  onSelect,
}: {
  selected: CustomerAccount | null;
  onSelect: (customer: CustomerAccount | null) => void;
}) {
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setSearch(input.trim()), 300);
    return () => clearTimeout(timer);
  }, [input]);
  const results = useCustomerSearch(search, search.length >= 2);

  return (
    <div className="mt-4">
      {selected ? (
        <div className="flex items-center justify-between rounded-md border border-primary/50 bg-primary/5 px-4 py-3 text-sm">
          <div>
            <p className="font-semibold">{selected.name}</p>
            <p className="text-xs text-muted-foreground">
              {selected.email}
              {selected.phone ? ` · ${selected.phone}` : ""}
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={() => onSelect(null)}>
            Đổi
          </Button>
        </div>
      ) : (
        <>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Tìm khách theo tên, email hoặc số điện thoại"
              aria-label="Tìm khách hàng"
            />
          </div>
          {search.length >= 2 && (
            <div className="mt-2 rounded-md border border-border">
              {results.isLoading ? (
                <p className="p-3 text-sm text-muted-foreground">Đang tìm…</p>
              ) : results.error ? (
                <p className="p-3 text-sm text-destructive">{results.error.message}</p>
              ) : !results.data?.length ? (
                <p className="p-3 text-sm text-muted-foreground">Không tìm thấy khách hàng.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {results.data.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        disabled={!item.is_active}
                        onClick={() => onSelect(item)}
                        className="w-full px-3 py-2 text-left text-sm hover:bg-accent disabled:opacity-50"
                      >
                        <span className="font-medium">{item.name}</span>
                        <span className="ml-2 text-xs text-muted-foreground">
                          {item.email}
                          {!item.is_active ? " · đã khóa" : ""}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function HoldCountdown({ deadline, onExpire }: { deadline: number; onExpire: () => void }) {
  const [now, setNow] = useState(() => Date.now());
  const expiredRef = useRef(false);
  const remaining = Math.max(0, deadline - now);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (remaining === 0 && !expiredRef.current) {
      expiredRef.current = true;
      onExpire();
    }
  }, [remaining, onExpire]);

  const minutes = Math.floor(remaining / 60_000);
  const seconds = Math.floor((remaining % 60_000) / 1000);
  const urgent = remaining < 2 * 60_000;

  return (
    <div
      className={cn(
        "flex items-center justify-between rounded-md border px-3 py-2 text-sm",
        urgent ? "border-destructive/50 bg-destructive/10" : "border-primary/40 bg-primary/5",
      )}
      role="timer"
      aria-live={urgent ? "assertive" : "off"}
    >
      <span className="flex items-center gap-2">
        <Timer className={cn("size-4", urgent ? "text-destructive" : "text-primary")} />
        Thời gian giữ ghế
      </span>
      <span className="font-mono text-lg font-bold tabular-nums">
        {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
      </span>
    </div>
  );
}

function OrderSummary({
  showtime,
  seats,
  combos,
  ticketTotal,
  comboTotal,
  hold,
  priced,
  onHoldExpired,
  action,
}: {
  showtime: ShowtimeSeatInfo;
  seats: ShowtimeSeat[];
  combos: Array<{ combo: CatalogCombo; quantity: number }>;
  ticketTotal: number;
  comboTotal: number;
  hold: SeatHold | null;
  /** At the payment step: the booking as the database priced it (combos, promotion, points). */
  priced: Booking | null;
  onHoldExpired: () => void;
  action: ReactNode;
}) {
  const requiredAge = minimumAge(showtime.age_rating);
  const sweetboxSeats = seats.filter(isSweetbox).length;

  return (
    <aside className="h-fit space-y-4 rounded-md border border-border p-5 lg:sticky lg:top-24">
      {hold && <HoldCountdown deadline={hold.deadline} onExpire={onHoldExpired} />}
      <div className="flex items-start gap-2">
        <AgeRatingBadge rating={showtime.age_rating} />
        <h2 className="font-semibold leading-snug">{showtime.movie_title}</h2>
      </div>
      {requiredAge > 0 && (
        <p className="rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
          Phim {showtime.age_rating.toUpperCase()}: chỉ dành cho khán giả từ {requiredAge} tuổi trở
          lên. Hệ thống kiểm tra ngày sinh trong tài khoản khi giữ ghế.
        </p>
      )}
      <dl className="space-y-1.5 text-sm">
        <SummaryRow label="Rạp" value={showtime.cinema_name} />
        <SummaryRow
          label="Phòng"
          value={`${showtime.room_name} · ${showtime.room_type.toUpperCase()}`}
        />
        {showtime.format_name && <SummaryRow label="Định dạng" value={showtime.format_name} />}
        <SummaryRow label="Ngày" value={formatLongDate(showtime.start_time)} />
        <SummaryRow
          label="Suất"
          value={`${formatTime(showtime.start_time)} – ${formatTime(showtime.end_time)}`}
        />
        <SummaryRow
          label="Ngôn ngữ"
          value={`${languageLabel(showtime.language)}${showtime.subtitle_type ? ` · ${showtime.subtitle_type}` : ""}`}
        />
      </dl>
      <dl className="space-y-1.5 border-t border-border pt-4 text-sm">
        <SummaryRow
          label={`Ghế (${seats.length}/${MAX_SEATS_PER_BOOKING})`}
          value={
            seats.length
              ? seats
                  .map((seat) => seat.seat_label)
                  .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
                  .join(", ")
              : "—"
          }
        />
        {sweetboxSeats > 0 && (
          <SummaryRow label="Trong đó Sweetbox" value={String(sweetboxSeats)} />
        )}
        <SummaryRow
          label={hold ? "Tiền vé" : "Tiền vé (ước tính)"}
          value={formatVnd(ticketTotal)}
        />
        {combos.map((item) => (
          <SummaryRow
            key={item.combo.id}
            label={`${item.combo.name} × ${item.quantity}`}
            value={formatVnd(Number(item.combo.unit_price) * item.quantity)}
          />
        ))}
        {hold && <SummaryRow label="Mã đơn" value={hold.booking.booking_code} />}
      </dl>
      {priced && (
        <dl className="space-y-1.5 border-t border-border pt-4 text-sm">
          <SummaryRow
            label="Tổng vé + combo"
            value={formatVnd(Number(priced.ticket_total) + Number(priced.combo_total))}
          />
          {Number(priced.discount_amount) > 0 && (
            <div className="flex justify-between gap-4 text-emerald-400">
              <dt>Khuyến mãi{priced.promotion_code ? ` (${priced.promotion_code})` : ""}</dt>
              <dd className="text-right font-medium">−{formatVnd(priced.discount_amount)}</dd>
            </div>
          )}
          {priced.points_used > 0 && (
            <SummaryRow label="Điểm đã dùng" value={`${priced.points_used} điểm`} />
          )}
        </dl>
      )}
      <div className="flex items-baseline justify-between border-t border-border pt-4">
        <span className="text-sm text-muted-foreground">
          {priced ? "Cần thanh toán" : "Tạm tính"}
        </span>
        <span className="font-display text-2xl font-bold text-primary">
          {formatVnd(priced ? Number(priced.final_amount) : ticketTotal + comboTotal)}
        </span>
      </div>
      {action}
    </aside>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}

function BookingSuccess({ booking, showtime }: { booking: Booking; showtime: ShowtimeSeatInfo }) {
  return (
    <section className="mx-auto max-w-lg rounded-md border border-border p-8 text-center">
      <CheckCircle2 className="mx-auto size-12 text-emerald-500" />
      <h1 className="mt-4 font-display text-3xl font-bold uppercase tracking-wide">
        Đặt vé thành công
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Mã đặt vé của bạn. Vui lòng xuất trình mã này tại quầy hoặc cửa soát vé.
      </p>
      <p className="mt-4 rounded-md bg-muted py-3 font-mono text-2xl font-bold tracking-widest">
        {booking.booking_code}
      </p>
      <dl className="mt-6 space-y-1.5 text-left text-sm">
        <SummaryRow label="Phim" value={showtime.movie_title} />
        <SummaryRow label="Rạp" value={`${showtime.cinema_name} · ${showtime.room_name}`} />
        <SummaryRow
          label="Suất chiếu"
          value={`${formatTime(showtime.start_time)}, ${formatLongDate(showtime.start_time)}`}
        />
        <SummaryRow label="Số ghế" value={String(booking.seat_count)} />
        <SummaryRow label="Tiền vé" value={formatVnd(booking.ticket_total)} />
        <SummaryRow label="Combo" value={formatVnd(booking.combo_total)} />
        {Number(booking.discount_amount) > 0 && (
          <SummaryRow label="Giảm giá" value={`−${formatVnd(booking.discount_amount)}`} />
        )}
        <SummaryRow label="Đã thanh toán" value={formatVnd(booking.final_amount)} />
        <SummaryRow label="Điểm tích lũy" value={`+${booking.points_earned}`} />
        <SummaryRow label="Trạng thái" value={booking.status} />
      </dl>
      <p className="mt-4 text-xs text-muted-foreground">
        Vé đã thanh toán không thể hủy hoặc hoàn tiền.
      </p>
      <div className="mt-6 flex justify-center gap-2">
        <Button asChild>
          <Link to="/booking/orders/$bookingId" params={{ bookingId: booking.id }}>
            Xem chi tiết vé
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/booking">
            <Ticket className="mr-2 size-4" />
            Đặt vé khác
          </Link>
        </Button>
      </div>
    </section>
  );
}
