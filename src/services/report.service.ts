import { apiClient } from "@/services/api.client";
import type { AggregationParams, ReportFilterParams, ReportRow } from "@/types/common.types";

export const reportService = {
  executeComplexFilterProcedure: (filters: ReportFilterParams) =>
    apiClient.post<ReportRow[]>("/reports/procedures/complex-filter", filters),
  executeAggregationProcedure: (params: AggregationParams) =>
    apiClient.post<ReportRow[]>("/reports/procedures/aggregation", params),
  callStoredFunction: (params: Record<string, unknown>) =>
    apiClient.post<{ result: unknown }>("/reports/functions/execute", params),
};
