import { apiClient, normalizePage } from "@/services/api.client";
import type { FilterParams, PaginatedResponse } from "@/types/common.types";

export class BaseCrudService<
  TEntity extends { id: string },
  TCreate,
  TUpdate,
  TFilter extends FilterParams = FilterParams,
> {
  constructor(private readonly resourcePath: string) {}

  async getAll(params?: TFilter): Promise<PaginatedResponse<TEntity>> {
    const response = await apiClient.get<unknown>(`/${this.resourcePath}`, { ...params });
    return normalizePage<TEntity>(
      response as TEntity[] | PaginatedResponse<TEntity>,
      params?.offset ?? 1,
      params?.limit ?? 20,
    );
  }

  getById(id: string): Promise<TEntity> {
    return apiClient.get<TEntity>(`/${this.resourcePath}/${encodeURIComponent(id)}`);
  }

  create(payload: TCreate): Promise<TEntity> {
    return apiClient.post<TEntity>(`/${this.resourcePath}`, payload);
  }

  update(id: string, payload: TUpdate): Promise<TEntity> {
    return apiClient.patch<TEntity>(`/${this.resourcePath}/${encodeURIComponent(id)}`, payload);
  }

  delete(id: string): Promise<void> {
    return apiClient.delete(`/${this.resourcePath}/${encodeURIComponent(id)}`);
  }
}
