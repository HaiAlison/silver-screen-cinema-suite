import { apiClient } from "@/services/api.client";
import type {
  OccupancyReportParams,
  OccupancyReportRow,
  RevenueReportParams,
  RevenueReportRow,
  SummaryReportParams,
  SummaryReportRow,
} from "@/types/report.types";

/** Cinema reports (`/reports`, admin only). Empty filters are left out of the query string. */
export const reportService = {
  revenue: (params: RevenueReportParams) =>
    apiClient.get<RevenueReportRow[]>("/reports/revenue", compact(params)),
  summary: (params: SummaryReportParams) =>
    apiClient.get<SummaryReportRow[]>("/reports/summary", compact(params)),
  occupancy: (params: OccupancyReportParams) =>
    apiClient.get<OccupancyReportRow[]>("/reports/occupancy", compact(params)),
};

function compact(params: object): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== ""),
  );
}
