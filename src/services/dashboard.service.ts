import { apiClient } from "@/services/api.client";
import type { DashboardMetrics, PaginatedResponse } from "@/types/common.types";
import type { Booking } from "@/types/booking.types";

export const dashboardService = {
  getMetrics: () => apiClient.get<DashboardMetrics>("/dashboard/metrics"),
  getRecentBookings: (pageSize = 6) =>
    apiClient.get<PaginatedResponse<Booking> | Booking[]>("/bookings", {
      page: 1,
      pageSize,
      sortBy: "createdAt",
      sortOrder: "desc",
    }),
};
