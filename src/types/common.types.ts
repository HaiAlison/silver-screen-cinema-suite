export interface PaginationParams {
  offset?: number;
  limit?: number;
}

export interface FilterParams extends PaginationParams {
  search?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  status?: string;
  cinemaId?: string;
  dateFrom?: string;
  dateTo?: string;
  /** Backend (NestJS) query names: time window and sorting. */
  from?: string;
  to?: string;
  sort_by?: string;
  sort_dir?: "ASC" | "DESC";
}

export interface PaginatedResponse<T> {
  results: T[];
  offset: number;
  limit: number;
  totalItems: number;
  totalPages: number;
}

export interface ApiErrorBody {
  message: string;
  code?: string;
  details?: unknown;
  status: number;
}

/**
 * `GET /reports/overview`. Totals cover every confirmed booking; the changes compare this
 * month with last month (null when last month had none). Money comes back as decimal strings.
 */
export interface DashboardMetrics {
  total_revenue: string;
  total_bookings: number;
  revenue_this_month: string;
  revenue_last_month: string;
  bookings_this_month: number;
  bookings_last_month: number;
  revenue_change_pct: string | null;
  bookings_change_pct: string | null;
  active_movies: number;
  registered_users: number;
}

export interface CreateDTO<T> {
  [key: string]: T[keyof T] | undefined;
}

export type UpdateDTO<T> = Partial<T>;

export type ReportRow = Record<string, string | number | boolean | null>;
