import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { cinemaQueryKeys } from "@/hooks/cinema-queries";
import { bookingFlowService } from "@/services/booking-flow.service";
import { bookingService } from "@/services/booking.service";
import type { Booking, IssueInvoiceDTO } from "@/types/booking.types";
import type {
  CatalogMovie,
  CheckoutInput,
  ComboSelection,
  HoldSeatsInput,
} from "@/types/booking-flow.types";

export const bookingFlowKeys = {
  all: [...cinemaQueryKeys.all, "booking-flow"] as const,
  movies: () => [...bookingFlowKeys.all, "movies"] as const,
  movie: (id: string) => [...bookingFlowKeys.all, "movie", id] as const,
  movieShowtimes: (id: string) => [...bookingFlowKeys.all, "movie", id, "showtimes"] as const,
  seats: (id: string) => [...bookingFlowKeys.all, "showtime", id, "seats"] as const,
  combos: () => [...bookingFlowKeys.all, "combos"] as const,
  customers: (search: string) => [...bookingFlowKeys.all, "customers", search] as const,
  promotions: (bookingId: string) => [...bookingFlowKeys.all, "promotions", bookingId] as const,
  booking: (id: string) => [...cinemaQueryKeys.entities("bookings"), "detail", id] as const,
  invoiceReceivers: (bookingId: string) =>
    [...bookingFlowKeys.all, "invoice-receivers", bookingId] as const,
};

/** Invoice details the booking's customer saved before, to pick one again. */
export function useInvoiceReceivers(bookingId: string, enabled: boolean) {
  return useQuery({
    queryKey: bookingFlowKeys.invoiceReceivers(bookingId),
    queryFn: () => bookingService.listInvoiceReceivers(bookingId),
    enabled,
  });
}

/** Issues the invoice (`sp_issue_booking_invoice`), then shows it on the booking. */
export function useIssueInvoice(bookingId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: IssueInvoiceDTO) => bookingService.issueInvoice(bookingId, payload),
    onSuccess: (result) => {
      queryClient.setQueryData(bookingFlowKeys.booking(bookingId), result.booking);
      void queryClient.invalidateQueries({ queryKey: bookingFlowKeys.invoiceReceivers(bookingId) });
    },
  });
}

/** One booking with its tickets, combos and payments (`GET /bookings/:id`). */
export function useBookingDetail(id: string | null | undefined) {
  return useQuery({
    queryKey: bookingFlowKeys.booking(id ?? ""),
    queryFn: () => bookingService.getDetails(id as string),
    enabled: Boolean(id),
  });
}

export function useCatalogMovies() {
  return useQuery({ queryKey: bookingFlowKeys.movies(), queryFn: bookingFlowService.listMovies });
}

export function useCatalogMovie(id: string) {
  return useQuery({
    queryKey: bookingFlowKeys.movie(id),
    queryFn: () => bookingFlowService.getMovie(id),
  });
}

export function useMovieShowtimes(movie: CatalogMovie | undefined) {
  return useQuery({
    queryKey: bookingFlowKeys.movieShowtimes(movie?.id ?? ""),
    queryFn: () => bookingFlowService.listMovieShowtimes(movie as CatalogMovie),
    enabled: Boolean(movie),
  });
}

export function useShowtimeSeats(id: string) {
  return useQuery({
    queryKey: bookingFlowKeys.seats(id),
    queryFn: () => bookingFlowService.getShowtimeSeats(id),
    refetchInterval: 30_000,
  });
}

export function useCatalogCombos() {
  return useQuery({ queryKey: bookingFlowKeys.combos(), queryFn: bookingFlowService.listCombos });
}

export function useCustomerSearch(search: string, enabled: boolean) {
  return useQuery({
    queryKey: bookingFlowKeys.customers(search),
    queryFn: () => bookingFlowService.searchCustomers(search),
    enabled,
  });
}

export function useHoldSeats(showtimeId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: HoldSeatsInput) => bookingFlowService.holdSeats(input),
    onSettled: () => queryClient.invalidateQueries({ queryKey: bookingFlowKeys.seats(showtimeId) }),
  });
}

export function useReleaseHold(showtimeId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (bookingId: string) => bookingFlowService.releaseHold(bookingId),
    onSettled: () => queryClient.invalidateQueries({ queryKey: bookingFlowKeys.seats(showtimeId) }),
  });
}

export function useCheckout(showtimeId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CheckoutInput) => bookingFlowService.checkout(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: bookingFlowKeys.seats(showtimeId) });
      void queryClient.invalidateQueries({ queryKey: cinemaQueryKeys.entities("bookings") });
      void queryClient.invalidateQueries({ queryKey: cinemaQueryKeys.recentBookings() });
    },
  });
}

/** Running promotions with the estimated discount for this held booking. */
export function useAvailablePromotions(booking: Booking | null) {
  return useQuery({
    // Totals in the key: the estimate and eligibility change when the order changes.
    queryKey: [
      ...bookingFlowKeys.promotions(booking?.id ?? ""),
      booking?.ticket_total,
      booking?.combo_total,
      booking?.promotion_id,
    ],
    queryFn: () => bookingFlowService.listPromotions(booking?.id as string),
    enabled: Boolean(booking),
  });
}

export function usePrepareCheckout() {
  return useMutation({
    mutationFn: ({ booking, selection }: { booking: Booking; selection: ComboSelection[] }) =>
      bookingFlowService.prepareCheckout(booking, selection),
  });
}

export function useApplyPromotion() {
  return useMutation({
    mutationFn: ({ booking, promotionId }: { booking: Booking; promotionId: string | null }) =>
      promotionId
        ? bookingFlowService.applyPromotion(booking, promotionId)
        : bookingFlowService.removePromotion(booking),
  });
}
