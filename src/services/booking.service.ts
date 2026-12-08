import { BaseCrudService } from "@/services/base-crud.service";
import { api } from "@/services/api";
import { apiClient } from "@/services/api.client";
import type {
  Booking,
  BookingDetailRecord,
  CreateBookingDTO,
  InvoiceReceiver,
  IssueInvoiceDTO,
  UpdateBookingDTO,
} from "@/types/booking.types";

export const bookingService = Object.assign(
  new BaseCrudService<Booking, CreateBookingDTO, UpdateBookingDTO>("bookings"),
  {
    /** `GET /bookings/:id`: booking with its tickets, combos and payments. */
    getDetails: (id: string) => api.get<BookingDetailRecord>(`/bookings/${encodeURIComponent(id)}`),
    /** `GET /bookings/:id/invoice-receivers`: invoice details the booking's customer saved before. */
    listInvoiceReceivers: (id: string) =>
      apiClient.get<InvoiceReceiver[]>(`/bookings/${encodeURIComponent(id)}/invoice-receivers`),
    /**
     * `POST /bookings/:id/invoice`: issues the invoice through `sp_issue_booking_invoice`.
     * Uses `apiClient` so a rejection carries the procedure's own error message.
     */
    issueInvoice: (id: string, payload: IssueInvoiceDTO) =>
      apiClient.post<{ message: string; receiverId: string | null; booking: BookingDetailRecord }>(
        `/bookings/${encodeURIComponent(id)}/invoice`,
        payload,
      ),
  },
);
