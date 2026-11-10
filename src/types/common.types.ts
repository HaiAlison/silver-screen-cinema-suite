export interface PaginationParams {
  page?: number;
  pageSize?: number;
}

export interface FilterParams extends PaginationParams {
  search?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  status?: string;
  cinemaId?: string;
  dateFrom?: string;
  dateTo?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface ApiErrorBody {
  message: string;
  code?: string;
  details?: unknown;
  status: number;
}

export interface DashboardMetrics {
  totalRevenue: number;
  totalBookings: number;
  activeMovies: number;
  registeredUsers: number;
  revenueChangePercent?: number;
  bookingsChangePercent?: number;
}

export interface CreateDTO<T> {
  [key: string]: T[keyof T] | undefined;
}

export type UpdateDTO<T> = Partial<T>;

export type ReportFilterParams = {
  dateFrom?: string;
  dateTo?: string;
  cinemaId?: string;
  minRevenue?: number;
};

export interface AggregationParams {
  groupBy: string;
  havingThreshold?: number;
}

export type ReportRow = Record<string, string | number | boolean | null>;