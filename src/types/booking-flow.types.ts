import type { Booking } from "@/types/booking.types";

/**
 * Contracts for the customer-facing booking flow
 * (movie list → movie detail & showtimes → seat map → combos → checkout).
 * Field names mirror the NestJS API responses exactly; money values come back as decimal strings.
 */

export type CatalogMovieStatus = "now_showing" | "coming_soon" | "ended" | (string & {});

export interface MovieFormat {
  id: string;
  format_name: string;
  description: string | null;
  surcharge: string;
  is_active: boolean;
}

/** `GET /movies` item and `GET /movies/:id` (the detail adds `formats`). */
export interface CatalogMovie {
  id: string;
  title: string;
  description: string | null;
  duration_minutes: number;
  age_rating: string;
  original_language: string | null;
  director: string | null;
  poster_url: string | null;
  trailer_url: string | null;
  status: CatalogMovieStatus;
  release_date: string;
  end_date: string | null;
  is_now_showing: boolean;
  total_formats: number;
  max_format_surcharge: string;
  movie_tier: string;
  formats?: MovieFormat[];
  genres?: string[];
  actors?: string[];
}

/** Showtime header returned with `GET /showtimes/:id/seats`. */
export interface ShowtimeSeatInfo {
  showtime_id: string;
  room_id: string;
  base_price: string;
  start_time: string;
  end_time: string;
  status: string;
  language: string;
  subtitle_type: string | null;
  movie_id: string;
  movie_title: string;
  age_rating: string;
  poster_url: string | null;
  duration_minutes: number;
  room_name: string;
  room_type: string;
  cinema_id: string;
  cinema_name: string;
}

/** One seat of `GET /showtimes/:id/seats`. */
export interface ShowtimeSeat {
  id: string;
  row: string;
  col: string;
  seat_label: string;
  seat_type_id: string;
  seat_type_code: string;
  seat_type_name: string;
  surcharge: string;
  color: string | null;
  price: string;
  is_booked: boolean;
}

export interface ShowtimeSeatMap {
  showtime: ShowtimeSeatInfo;
  total_seats: number;
  booked_seats: number;
  seats: ShowtimeSeat[];
}

/** `GET /combos` item. */
export interface CatalogCombo {
  id: string;
  name: string;
  description: string | null;
  unit_price: string;
  image_url: string | null;
  status: string;
}

/** `GET /users` item, used by staff to book on behalf of a customer. */
export interface CustomerAccount {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: string;
  is_active: boolean;
}

export type PaymentMethod =
  "momo" | "zalopay" | "vnpay" | "shopeepay" | "credit_card" | "banking" | "cash";

/**
 * `POST /bookings/create` body. Prices are not sent: with `seat_ids` the database
 * (sp_insert_booking) derives ticket_total from showtime.base_price + seat_type.surcharge
 * and creates the booking_detail rows itself.
 */
export interface CreateBookingRequest {
  booking_code: string;
  user_id: string;
  showtime_id: string;
  seat_ids: string[];
  promotion_id?: string;
  points_used?: number;
  invoice_receiver_id?: string;
}

export interface CreateBookingResponse {
  message: string;
  bookingId: string | null;
  ticketTotal?: number;
  comboTotal?: number;
  discountAmount?: number;
  finalAmount?: number;
  tickets?: Array<{
    ticketNo: number;
    seatId: string;
    seatLabel: string;
    seatType: string | null;
    price: number;
    qrcode: string;
  }>;
}

export interface CreatePaymentRequest {
  method: PaymentMethod;
  amount: number;
  status?: "pending" | "success" | "failed";
}

export interface CreatePaymentResponse {
  paymentId: string;
  message: string;
}

/** Seats to hold for one customer on one showtime. */
export interface HoldSeatsInput {
  userId: string;
  showtimeId: string;
  seatIds: string[];
  promotionId?: string;
  pointsUsed?: number;
  invoiceReceiverId?: string;
}

export interface CheckoutInput {
  /** The held (pending) booking. */
  booking: Booking;
  combos: Array<{ comboId: string; quantity: number }>;
  /** Combos already attached to the booking by an earlier attempt. */
  attachedComboIds: string[];
  method: PaymentMethod;
}

export interface CheckoutResult {
  booking: Booking;
}
