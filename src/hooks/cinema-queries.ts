import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { bookingService } from "@/services/booking.service";
import { comboService } from "@/services/combo.service";
import { dashboardService } from "@/services/dashboard.service";
import { movieService } from "@/services/movie.service";
import { reportService } from "@/services/report.service";
import { roomService } from "@/services/room.service";
import { showtimeService } from "@/services/showtime.service";
import { userService } from "@/services/user.service";
import { normalizePage } from "@/services/api.client";
import type { FilterParams } from "@/types/common.types";
import type { Booking } from "@/types/booking.types";
import type {
  OccupancyReportParams,
  RevenueReportParams,
  SummaryReportParams,
} from "@/types/report.types";
import type { BaseCrudService } from "@/services/base-crud.service";
import type { OptionSource, SelectOption, StaticOptions } from "@/types/form.types";

export const cinemaQueryKeys = {
  all: ["cinema"] as const,
  dashboard: () => [...cinemaQueryKeys.all, "dashboard"] as const,
  metrics: () => [...cinemaQueryKeys.dashboard(), "metrics"] as const,
  recentBookings: () => [...cinemaQueryKeys.dashboard(), "recent-bookings"] as const,
  entities: (resource: string) => [...cinemaQueryKeys.all, resource] as const,
  entityList: (resource: string, params: FilterParams) =>
    [...cinemaQueryKeys.entities(resource), params] as const,
  entityDetail: (resource: string, id: string) =>
    [...cinemaQueryKeys.entities(resource), "detail", id] as const,
  /** Nested under the resource key, so a create/update/delete there refreshes the dropdown too. */
  lookup: (resource: string) => [...cinemaQueryKeys.entities(resource), "lookup"] as const,
};

/** Turns inline options into `{ value, label }` pairs. */
export function toSelectOptions(options: StaticOptions | undefined): SelectOption[] {
  return (options ?? []).map((option) =>
    typeof option === "string" ? { value: option, label: option.replaceAll("_", " ") } : option,
  );
}

/** Options of a dropdown field: inline ones as they are, or those loaded from `source`. */
export function useSelectOptions(source?: OptionSource, options?: StaticOptions) {
  const query = useQuery({
    queryKey: cinemaQueryKeys.lookup(source?.key ?? "none"),
    queryFn: () => source!.load(),
    enabled: Boolean(source),
    staleTime: 60_000,
  });
  return {
    options: source ? (query.data ?? []) : toSelectOptions(options),
    isLoading: Boolean(source) && query.isLoading,
    error: source ? query.error : null,
  };
}

export function useDashboardMetrics() {
  return useQuery({ queryKey: cinemaQueryKeys.metrics(), queryFn: dashboardService.getMetrics });
}

export function useRecentBookings() {
  return useQuery({
    queryKey: cinemaQueryKeys.recentBookings(),
    queryFn: async () => normalizePage<Booking>(await dashboardService.getRecentBookings(), 1, 6),
  });
}

export function useEntityList<TEntity extends { id: string }>(
  resource: string,
  service: Pick<BaseCrudService<TEntity, unknown, unknown>, "getAll">,
  params: FilterParams,
) {
  return useQuery({
    queryKey: cinemaQueryKeys.entityList(resource, params),
    queryFn: () => service.getAll(params),
  });
}

/** One record (`GET /<resource>/:id`); refreshed by the resource's create/update/delete. */
export function useEntityDetail<TEntity extends { id: string }>(
  resource: string,
  service: Pick<BaseCrudService<TEntity, unknown, unknown>, "getById">,
  id: string,
) {
  return useQuery({
    queryKey: cinemaQueryKeys.entityDetail(resource, id),
    queryFn: () => service.getById(id),
  });
}

export function useEntityMutations<TEntity extends { id: string }, TCreate, TUpdate>(
  resource: string,
  service: Pick<BaseCrudService<TEntity, TCreate, TUpdate>, "create" | "update" | "delete">,
) {
  const queryClient = useQueryClient();
  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: cinemaQueryKeys.entities(resource) });
  const onError = (error: Error) => toast.error(error.message);
  const onSuccess = (message: string) => {
    toast.success(message);
    void invalidate();
  };

  const create = useMutation({
    mutationFn: (payload: TCreate) => service.create(payload),
    onSuccess: () => onSuccess(`${resourceLabel(resource)} created successfully`),
    onError,
  });
  const update = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: TUpdate }) => service.update(id, payload),
    onSuccess: () => onSuccess(`${resourceLabel(resource)} updated successfully`),
    onError,
  });
  const remove = useMutation({
    mutationFn: (id: string) => service.delete(id),
    onSuccess: () => onSuccess(`${resourceLabel(resource)} deleted successfully`),
    onError,
  });

  return { create, update, remove };
}

function resourceLabel(resource: string): string {
  return resource.charAt(0).toUpperCase() + resource.slice(1, -1);
}

/** Reports run on demand (a button), so each one is a mutation rather than a cached query. */
export function useReportQueries() {
  const revenue = useMutation({
    mutationFn: (params: RevenueReportParams) => reportService.revenue(params),
  });
  const summary = useMutation({
    mutationFn: (params: SummaryReportParams) => reportService.summary(params),
  });
  const occupancy = useMutation({
    mutationFn: (params: OccupancyReportParams) => reportService.occupancy(params),
  });
  return { revenue, summary, occupancy };
}
