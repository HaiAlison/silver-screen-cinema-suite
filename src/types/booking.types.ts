export type BookingStatus =
  "pending" | "confirmed" | "paid" | "cancelled" | "expired" | (string & {});

/** Booking record as returned by `GET /bookings`. Money fields come back as decimal strings. */
export interface Booking {
  id: string;
  booking_code: string;
  user_id: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string | null;
  showtime_id: string;
  cinema_name: string;
  room_name: string;
  movie_title: string;
  show_time: string;
  promotion_id: string | null;
  promotion_code: string | null;
  invoice_receiver_id: string | null;
  booking_time: string;
  ticket_total: string;
  combo_total: string;
  discount_amount: string;
  points_used: number;
  points_earned: number;
  final_amount: string;
  status: BookingStatus;
  expire_at: string | null;
  confirmed_at: string | null;
  created_at: string;
  seat_count: number;
}

export type BookingTicketStatus = "active" | "used" | "cancelled" | (string & {});

/** One ticket (BOOKING_DETAIL row) of `GET /bookings/:id`. */
export interface BookingTicket {
  id: string;
  ticket_no: number | null;
  seat_id: string;
  seat_label: string;
  seat_type: string | null;
  price: string;
  status: BookingTicketStatus;
  qrcode: string | null;
}

/** One BOOKING_COMBO row of `GET /bookings/:id`. */
export interface BookingComboLine {
  combo_id: string;
  name: string;
  image_url: string | null;
  quantity: number;
  unit_price: string;
  subtotal: string;
}

/** One PAYMENT row (with its online/offline specialisation) of `GET /bookings/:id`. */
export interface BookingPayment {
  id: string;
  amount: string;
  method: string;
  status: "pending" | "success" | "failed" | "refunded" | (string & {});
  paid_at: string | null;
  created_at: string;
  channel: "online" | "offline" | null;
  provider: string | null;
  transaction_id: string | null;
  receipt_no: string | null;
}

/** Invoice details saved by a customer (INVOICE_RECEIVER, with its CORPORATE_CLIENT if any). */
export interface InvoiceReceiver {
  receiver_id: string;
  billing_address: string;
  billing_email: string;
  /** Null for a personal invoice. */
  tax_code: string | null;
  company_name: string | null;
  representative: string | null;
}

/**
 * `POST /bookings/:id/invoice` body (runs `sp_issue_booking_invoice`): either `receiver_id`
 * of saved details, or new details (`tax_code` + company fields for a company invoice).
 */
export interface IssueInvoiceDTO {
  receiver_id?: string;
  billing_address?: string;
  billing_email?: string;
  tax_code?: string;
  company_name?: string;
  representative?: string;
}

/** `GET /bookings/:id`: booking header plus its tickets, combos and payments. */
export interface BookingDetailRecord extends Omit<Booking, "seat_count"> {
  show_end_time: string;
  language: string;
  subtitle_type: string | null;
  movie_id: string;
  age_rating: string;
  poster_url: string | null;
  duration_minutes: number;
  room_type: string;
  cinema_address: string | null;
  promotion_name: string | null;
  updated_at: string;
  tickets: BookingTicket[];
  combos: BookingComboLine[];
  payments: BookingPayment[];
  /** Who the invoice was issued to; null while no invoice has been issued. */
  invoice: InvoiceReceiver | null;
}

export interface CreateBookingDTO {
  showtime_id: string;
  user_id?: string;
  ticket_total?: number;
  combo_total?: number;
  discount_amount?: number;
  promotion_id?: string | null;
  promotion_code?: string | null;
  points_used?: number;
  invoice_receiver_id?: string | null;
}

export type UpdateBookingDTO = Partial<CreateBookingDTO> & { status?: BookingStatus };
