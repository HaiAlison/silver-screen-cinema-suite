export type BookingStatus =
  "pending" | "confirmed" | "paid" | "cancelled" | "expired" | (string & {});

export interface BookingDetail {
  id: string;
  seatId: string;
  seatLabel: string;
  comboId?: string;
  comboName?: string;
  quantity?: number;
  unitPrice: number;
}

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
  details?: BookingDetail[];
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
