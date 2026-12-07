/**
 * Contracts of the `/reports` API (plain-SQL reports, admin only).
 * Query names are the API's (snake_case); money values come back as decimal strings.
 */

/** Filters every report accepts. Dates are `YYYY-MM-DD`, inclusive, Vietnam time. */
export interface ReportFilterParams {
  date_from?: string | undefined;
  date_to?: string | undefined;
  cinema_id?: string | undefined;
}

export interface RevenueReportParams extends ReportFilterParams {
  /** Keeps only groups whose net revenue is at least this (HAVING). */
  min_revenue?: number | undefined;
}

export type ReportGroupBy = "cinema" | "movie" | "room" | "month";

export interface SummaryReportParams extends RevenueReportParams {
  group_by?: ReportGroupBy | undefined;
}

export interface OccupancyReportParams extends ReportFilterParams {
  /** Keeps only showtimes filled at most this much (0–100). */
  max_occupancy?: number | undefined;
  limit?: number | undefined;
}

interface RevenueMeasures {
  bookings: number;
  tickets_sold: number;
  ticket_revenue: string;
  combo_revenue: string;
  discount_amount: string;
  net_revenue: string;
}

/** `GET /reports/revenue`: one row per cinema and movie. */
export interface RevenueReportRow extends RevenueMeasures {
  cinema_id: string;
  cinema_name: string;
  movie_id: string;
  movie_title: string;
  showtimes: number;
}

/** `GET /reports/summary`: one row per group. */
export interface SummaryReportRow extends RevenueMeasures {
  group_key: string;
  group_label: string;
  avg_booking_value: string;
}

/** `GET /reports/occupancy`: one row per showtime. */
export interface OccupancyReportRow {
  showtime_id: string;
  start_time: string;
  status: string;
  cinema_name: string;
  room_name: string;
  movie_title: string;
  total_seats: number;
  seats_sold: number;
  occupancy_pct: string | null;
  net_revenue: string;
}
