import { apiClient, normalizePage } from "@/services/api.client";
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
  CheckoutInput,
  CheckoutResult,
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

  addSeats(bookingId: string, seatIds: string[]): Promise<unknown> {
    return apiClient.post(`/bookings/${encodeURIComponent(bookingId)}/seats/batch`, {
      seats: seatIds.map((seat_id) => ({ seat_id })),
    });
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
   * Seat hold (báo cáo 3.4 & 3.8): creates a `pending` booking — the database stamps
   * `expire_at = now() + 15 min` — and inserts every seat in ONE request, so the seat
   * triggers (double booking, single empty seat, wrong room) run in a single transaction:
   * either all seats are held or none. If the seats are rejected the empty booking is
   * soft-deleted right away.
   */
  async holdSeats(input: HoldSeatsInput): Promise<Booking> {
    const code = generateBookingCode();
    const created = await this.createBooking({
      booking_code: code,
      user_id: input.userId,
      showtime_id: input.showtimeId,
      ticket_total: input.ticketTotal,
      combo_total: input.comboTotal,
      discount_amount: input.discountAmount,
      promotion_id: input.promotionId,
      points_used: input.pointsUsed,
      invoice_receiver_id: input.invoiceReceiverId,
    });
    const bookingId = created.bookingId;
    if (!bookingId) throw new Error("Máy chủ không trả về mã đơn vừa tạo.");

    try {
      await this.addSeats(bookingId, input.seatIds);
      const booking = await this.findBookingByCode(code);
      if (!booking) throw new Error(`Đã giữ ghế cho đơn ${code} nhưng không tải lại được đơn.`);
      return booking;
    } catch (error) {
      await this.deleteBooking(bookingId).catch(() => undefined);
      throw error;
    }
  },

  /** Releases a hold (soft-deletes the pending booking) so its seats become free again. */
  releaseHold(bookingId: string): Promise<void> {
    return this.deleteBooking(bookingId);
  },

  /**
   * Adds the F&B combos to the held booking (BOOKING_COMBO always hangs off a booking, 3.7),
   * reloads it so the amount paid is the database-derived `final_amount` (3.8), then pays.
   * Skips combos that were already attached by an earlier, failed payment attempt.
   */
  async checkout(input: CheckoutInput): Promise<CheckoutResult> {
    const attached = new Set(input.attachedComboIds);
    for (const item of input.combos) {
      if (item.quantity <= 0 || attached.has(item.comboId)) continue;
      await this.addCombo(input.booking.id, item.comboId, item.quantity);
      attached.add(item.comboId);
    }
    const priced = (await this.findBookingByCode(input.booking.booking_code)) ?? input.booking;
    try {
      await this.pay(priced.id, {
        method: input.method,
        amount: Number(priced.final_amount),
        status: "success",
      });
    } catch (error) {
      throw new CheckoutError((error as Error).message, priced, [...attached]);
    }
    const paid = (await this.findBookingByCode(priced.booking_code)) ?? priced;
    return { booking: paid };
  },
};

/** Payment failed after combos were attached: carries what is already on the booking. */
export class CheckoutError extends Error {
  constructor(
    message: string,
    readonly booking: Booking,
    readonly attachedComboIds: string[],
  ) {
    super(message);
    this.name = "CheckoutError";
  }
}
