import { apiClient } from "@/services/api.client";
import type { DashboardMetrics, PaginatedResponse } from "@/types/common.types";
import type { Booking } from "@/types/booking.types";

export const dashboardService = {
  getMetrics: () => apiClient.get<DashboardMetrics>("/reports/overview"),
  getRecentBookings: (pageSize = 6) =>
    apiClient.get<PaginatedResponse<Booking> | Booking[]>("/bookings", {
      offset: 1,
      limit: pageSize,
      sort_by: "booking_time",
      sort_dir: "DESC",
    }),
};
