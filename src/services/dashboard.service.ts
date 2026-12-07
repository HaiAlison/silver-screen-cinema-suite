import { apiClient } from "@/services/api.client";
import type { DashboardMetrics, PaginatedResponse } from "@/types/common.types";
import type { Booking } from "@/types/booking.types";

export const dashboardService = {
  getMetrics: () => apiClient.get<DashboardMetrics>("/dashboard/metrics"),
  getRecentBookings: (pageSize = 6) =>
    apiClient.get<PaginatedResponse<Booking> | Booking[]>("/bookings", {
      offset: 1,
      limit: pageSize,
      sortBy: "created_at",
      sortOrder: "desc",
    }),
};
