export type BookingStatus = "PENDING" | "PAID" | "CANCELLED";

export interface BookingDetail {
  id: string;
  seatId: string;
  seatLabel: string;
  comboId?: string;
  comboName?: string;
  quantity?: number;
  unitPrice: number;
}

export interface Booking {
  id: string;
  bookingCode: string;
  userId: string;
  showtimeId: string;
  totalAmount: number;
  discountAmount: number;
  finalAmount: number;
  status: BookingStatus;
  createdAt: string;
  details: BookingDetail[];
}

export type CreateBookingDTO = Omit<Booking, "id" | "createdAt">;
export type UpdateBookingDTO = Partial<CreateBookingDTO>;
