import { apiClient, normalizePage } from "@/services/api.client";
import { bookingService } from "@/services/booking.service";
import { showtimeService } from "@/services/showtime.service";
import type { Booking } from "@/types/booking.types";
import type {
  CatalogCombo,
  CatalogMovie,
  CreateBookingRequest,
  CreateBookingResponse,
  CreatePaymentRequest,
  CreatePaymentResponse,
  CustomerAccount,
  AvailablePromotion,
  CheckoutInput,
  CheckoutResult,
  ComboSelection,
  PrepareCheckoutResult,
  HoldSeatsInput,
  ShowtimeSeatMap,
} from "@/types/booking-flow.types";
import type { PaginatedResponse } from "@/types/common.types";
import type { Showtime } from "@/types/showtime.types";

function generateBookingCode(): string {
  const stamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).slice(2, 5).toUpperCase();
  return `BK${stamp}${random}`;
}

export const bookingFlowService = {
  async listMovies(): Promise<CatalogMovie[]> {
    const page = await apiClient.get<PaginatedResponse<CatalogMovie> | CatalogMovie[]>("/movies", {
      offset: 1,
      limit: 100,
    });
    return normalizePage<CatalogMovie>(page, 1, 100).results;
  },

  getMovie(id: string): Promise<CatalogMovie> {
    return apiClient.get<CatalogMovie>(`/movies/${encodeURIComponent(id)}`);
  },

  /**
   * Upcoming showtimes of one movie. The API has no movie_id filter, so search by title
   * (matches movie or cinema name) and keep only this movie's showtimes.
   */
  async listMovieShowtimes(movie: Pick<CatalogMovie, "id" | "title">): Promise<Showtime[]> {
    const page = await showtimeService.getAll({
      search: movie.title,
      offset: 1,
      limit: 200,
      from: new Date().toISOString(),
      sort_by: "start_time",
      sort_dir: "ASC",
    });
    return page.results.filter((showtime) => showtime.movie_id === movie.id);
  },

  getShowtimeSeats(id: string): Promise<ShowtimeSeatMap> {
    return apiClient.get<ShowtimeSeatMap>(`/showtimes/${encodeURIComponent(id)}/seats`);
  },

  listCombos(): Promise<CatalogCombo[]> {
    return apiClient.get<CatalogCombo[]>("/combos");
  },

  async searchCustomers(search: string): Promise<CustomerAccount[]> {
    const page = await apiClient.get<PaginatedResponse<CustomerAccount> | CustomerAccount[]>(
      "/users",
      { search_string: search, offset: 1, limit: 10 },
    );
    return normalizePage<CustomerAccount>(page, 1, 10).results;
  },

  async findBookingByCode(code: string): Promise<Booking | null> {
    const page = await apiClient.get<PaginatedResponse<Booking> | Booking[]>("/bookings", {
      search: code,
      offset: 1,
      limit: 5,
    });
    return normalizePage<Booking>(page, 1, 5).results.find((b) => b.booking_code === code) ?? null;
  },

  createBooking(payload: CreateBookingRequest): Promise<CreateBookingResponse> {
    return apiClient.post<CreateBookingResponse>("/bookings/create", payload);
  },

  addCombo(bookingId: string, comboId: string, quantity: number): Promise<unknown> {
    return apiClient.post(`/bookings/${encodeURIComponent(bookingId)}/combos`, {
      combo_id: comboId,
      quantity,
    });
  },

  deleteBooking(bookingId: string): Promise<void> {
    return apiClient.delete(`/bookings/${encodeURIComponent(bookingId)}`);
  },

  pay(bookingId: string, payload: CreatePaymentRequest): Promise<CreatePaymentResponse> {
    return apiClient.post<CreatePaymentResponse>(
      `/bookings/${encodeURIComponent(bookingId)}/payments`,
      payload,
    );
  },

  /**
   * Seat hold (báo cáo 3.4 & 3.8): one `POST /bookings/create` with `seat_ids` creates the
   * `pending` booking (expire_at = now() + 15 min) and its tickets inside sp_insert_booking,
   * so the seat triggers (double booking, single empty seat, wrong room) run in the same
   * transaction: either the booking and all seats are created or nothing is. Prices are
   * computed by the database, never sent from the client.
   */
  async holdSeats(input: HoldSeatsInput): Promise<Booking> {
    const code = generateBookingCode();
    const created = await this.createBooking({
      booking_code: code,
      user_id: input.userId,
      showtime_id: input.showtimeId,
      seat_ids: input.seatIds,
      ...(input.promotionId ? { promotion_id: input.promotionId } : {}),
      ...(input.pointsUsed ? { points_used: input.pointsUsed } : {}),
      ...(input.invoiceReceiverId ? { invoice_receiver_id: input.invoiceReceiverId } : {}),
    });
    if (!created.bookingId) throw new Error("Máy chủ không trả về mã đơn vừa tạo.");

    const booking = await this.findBookingByCode(code);
    if (!booking) throw new Error(`Đã giữ ghế cho đơn ${code} nhưng không tải lại được đơn.`);
    return booking;
  },

  /** Releases a hold (soft-deletes the pending booking) so its seats become free again. */
  releaseHold(bookingId: string): Promise<void> {
    return this.deleteBooking(bookingId);
  },

  async reloadBooking(booking: Booking): Promise<Booking> {
    return (await this.findBookingByCode(booking.booking_code)) ?? booking;
  },

  /**
   * Makes the booking's BOOKING_COMBO rows match the selection (3.7). Reads what is on the
   * booking now, so it is safe to repeat after a refresh or a failed attempt. A changed
   * quantity is removed and re-added because adding to an existing combo sums quantities.
   * Returns whether anything changed.
   */
  async syncCombos(bookingId: string, selection: ComboSelection[]): Promise<boolean> {
    const detail = await bookingService.getDetails(bookingId);
    const current = new Map(detail.combos.map((line) => [line.combo_id, line.quantity]));
    const wanted = new Map(
      selection.filter((item) => item.quantity > 0).map((item) => [item.comboId, item.quantity]),
    );
    let changed = false;
    for (const comboId of new Set([...current.keys(), ...wanted.keys()])) {
      const have = current.get(comboId) ?? 0;
      const want = wanted.get(comboId) ?? 0;
      if (have === want) continue;
      if (have > 0) {
        await apiClient.delete(
          `/bookings/${encodeURIComponent(bookingId)}/combos/${encodeURIComponent(comboId)}`,
        );
      }
      if (want > 0) await this.addCombo(bookingId, comboId, want);
      changed = true;
    }
    return changed;
  },

  listPromotions(bookingId: string): Promise<AvailablePromotion[]> {
    return apiClient.get<AvailablePromotion[]>("/promotions/available", {
      booking_id: bookingId,
    });
  },

  /**
   * Attaches a promotion through sp_update_booking: the database checks validity, usage
   * limits, per-customer limit and minimum order, then sets discount_amount to the cap of
   * fn_calc_promotion_max_discount for the current totals (3.6).
   */
  async applyPromotion(booking: Booking, promotionId: string): Promise<Booking> {
    await apiClient.patch(`/bookings/${encodeURIComponent(booking.id)}`, {
      promotion_id: promotionId,
    });
    return this.reloadBooking(booking);
  },

  async removePromotion(booking: Booking): Promise<Booking> {
    await apiClient.patch(`/bookings/${encodeURIComponent(booking.id)}`, {
      clear_promotion: true,
    });
    return this.reloadBooking(booking);
  },

  /**
   * Before the payment step: puts the selected combos on the booking, then re-applies an
   * attached promotion because its discount was computed from the old totals. If the
   * promotion no longer fits (e.g. below the minimum order), it is removed and reported.
   */
  async prepareCheckout(
    booking: Booking,
    selection: ComboSelection[],
  ): Promise<PrepareCheckoutResult> {
    const changed = await this.syncCombos(booking.id, selection);
    let promotionDropped: string | null = null;
    if (changed && booking.promotion_id) {
      try {
        await apiClient.patch(`/bookings/${encodeURIComponent(booking.id)}`, {
          promotion_id: booking.promotion_id,
        });
      } catch (error) {
        await apiClient.patch(`/bookings/${encodeURIComponent(booking.id)}`, {
          clear_promotion: true,
        });
        promotionDropped = (error as Error).message;
      }
    }
    return { booking: await this.reloadBooking(booking), promotionDropped };
  },

  /** Pays the database-derived `final_amount` (3.8) of the held booking. */
  async checkout(input: CheckoutInput): Promise<CheckoutResult> {
    const priced = await this.reloadBooking(input.booking);
    try {
      await this.pay(priced.id, {
        method: input.method,
        amount: Number(priced.final_amount),
        status: "success",
      });
    } catch (error) {
      throw new CheckoutError((error as Error).message, priced);
    }
    return { booking: await this.reloadBooking(priced) };
  },
};

/** Payment failed: carries the booking as the database priced it. */
export class CheckoutError extends Error {
  constructor(
    message: string,
    readonly booking: Booking,
  ) {
    super(message);
    this.name = "CheckoutError";
  }
}
