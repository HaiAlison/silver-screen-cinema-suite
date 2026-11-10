import { BaseCrudService } from "@/services/base-crud.service";
import { apiClient } from "@/services/api.client";
import type { Booking, CreateBookingDTO, UpdateBookingDTO } from "@/types/booking.types";

export const bookingService = Object.assign(
  new BaseCrudService<Booking, CreateBookingDTO, UpdateBookingDTO>("bookings"),
  { getDetails: (id: string) => apiClient.get<Booking>(`/bookings/${encodeURIComponent(id)}`) },
);