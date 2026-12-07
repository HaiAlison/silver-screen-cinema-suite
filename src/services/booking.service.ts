import { BaseCrudService } from "@/services/base-crud.service";
import { api } from "@/services/api";
import type {
  Booking,
  BookingDetailRecord,
  CreateBookingDTO,
  UpdateBookingDTO,
} from "@/types/booking.types";

export const bookingService = Object.assign(
  new BaseCrudService<Booking, CreateBookingDTO, UpdateBookingDTO>("bookings"),
  {
    /** `GET /bookings/:id`: booking with its tickets, combos and payments. */
    getDetails: (id: string) => api.get<BookingDetailRecord>(`/bookings/${encodeURIComponent(id)}`),
  },
);
