import axios, { type AxiosError, type AxiosInstance, type AxiosResponse } from "axios";
import { withAuth } from "@/services/api";
import type { ApiErrorBody, PaginatedResponse } from "@/types/common.types";

export class ApiError extends Error implements ApiErrorBody {
  readonly status: number;
  readonly code?: string;
  readonly details?: unknown;

  constructor(error: ApiErrorBody) {
    super(error.message);
    this.name = "ApiError";
    this.status = error.status;
    // this.code = error.code;
    this.details = error.details;
  }
}

const BASE_URL = import.meta.env.VITE_API_BASE_URL || "";

export const axiosInstance: AxiosInstance = axios.create({
  baseURL: BASE_URL.replace(/\/+$/, ""),
  timeout: 15_000,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
});

// Must come before the error-shaping interceptor below: the token refresh needs the raw 401.
withAuth(axiosInstance);

// Response Interceptor: Transforms responses and errors to match ApiError contract
axiosInstance.interceptors.response.use(
  (response: AxiosResponse) => {
    if (response.status === 204 && response.data === "") {
      response.data = undefined;
    }
    return response;
  },
  (error: unknown) => {
    if (axios.isAxiosError(error)) {
      if (error.code === "ECONNABORTED" || error.message?.includes("timeout")) {
        return Promise.reject(
          new ApiError({
            message: "The request timed out. Please try again.",
            status: 408,
          }),
        );
      }

      if (error.response) {
        const status = error.response.status;
        const data = error.response.data as
          { message?: string | string[]; code?: string } | undefined;
        let message = `Request failed (${status})`;
        if (data?.message) {
          message = Array.isArray(data.message) ? data.message.join(", ") : data.message;
        } else if (error.message) {
          message = error.message;
        }
        return Promise.reject(
          new ApiError({
            message,
            status,
            // code: data?.code,
            details: error.response.data,
          }),
        );
      }

      return Promise.reject(
        new ApiError({
          message: error.message || "Network Error",
          status: 0,
        }),
      );
    }

    if (error instanceof ApiError) {
      return Promise.reject(error);
    }

    return Promise.reject(
      new ApiError({
        message:
          error instanceof Error ? error.message : "Unable to connect to the cinema service.",
        status: 0,
      }),
    );
  },
);

export const apiClient = {
  get: <T>(path: string, params?: Record<string, unknown>): Promise<T> =>
    axiosInstance.get<T>(path, { params }).then((res) => res.data),
  post: <T>(path: string, payload?: unknown): Promise<T> =>
    axiosInstance.post<T>(path, payload, undefined).then((res) => res.data),
  put: <T>(path: string, payload: unknown): Promise<T> =>
    axiosInstance.put<T>(path, payload, undefined).then((res) => res.data),
  patch: <T>(path: string, payload: unknown): Promise<T> =>
    axiosInstance.patch<T>(path, payload, undefined).then((res) => res.data),
  delete: (path: string): Promise<void> =>
    axiosInstance.delete(path, undefined).then((res) => res.data),
};

export function normalizePage<T>(
  response: PaginatedResponseLike<T>,
  page = 1,
  pageSize = 20,
): PaginatedResponse<T> {
  if (Array.isArray(response)) {
    return {
      results: response,
      offset: page,
      limit: pageSize,
      totalItems: response.length,
      totalPages: pageSize > 0 ? Math.ceil(response.length / pageSize) : 0,
    };
  }

  if (response && typeof response === "object") {
    const raw = response as Record<string, unknown>;
    const nestedData =
      raw["data"] && typeof raw["data"] === "object" && !Array.isArray(raw["data"])
        ? (raw["data"] as Record<string, unknown>)
        : null;

    const source = nestedData ?? raw;

    const items: T[] = Array.isArray(source["results"])
      ? (source["results"] as T[])
      : Array.isArray(source["data"])
        ? (source["data"] as T[])
        : Array.isArray(raw["data"])
          ? (raw["data"] as T[])
          : [];

    const resolvedTotal: number =
      typeof source["totalItems"] === "number"
        ? source["totalItems"]
        : typeof source["total"] === "number"
          ? source["total"]
          : typeof raw["totalItems"] === "number"
            ? (raw["totalItems"] as number)
            : typeof raw["total"] === "number"
              ? (raw["total"] as number)
              : items.length;

    const resolvedPageSize: number =
      typeof source["limit"] === "number"
        ? source["limit"]
        : typeof source["pageSize"] === "number"
          ? source["pageSize"]
          : typeof raw["limit"] === "number"
            ? (raw["limit"] as number)
            : typeof raw["pageSize"] === "number"
              ? (raw["pageSize"] as number)
              : pageSize;

    const resolvedPage: number =
      typeof source["offset"] === "number"
        ? source["offset"]
        : typeof source["page"] === "number"
          ? source["page"]
          : typeof raw["offset"] === "number"
            ? (raw["offset"] as number)
            : typeof raw["page"] === "number"
              ? (raw["page"] as number)
              : page;

    const resolvedTotalPages: number =
      typeof source["totalPages"] === "number"
        ? source["totalPages"]
        : typeof raw["totalPages"] === "number"
          ? (raw["totalPages"] as number)
          : resolvedPageSize > 0
            ? Math.ceil(resolvedTotal / resolvedPageSize)
            : 0;

    return {
      results: items,
      offset: resolvedPage,
      limit: resolvedPageSize,
      totalItems: resolvedTotal,
      totalPages: resolvedTotalPages,
    };
  }

  return { results: [], offset: page, limit: pageSize, totalItems: 0, totalPages: 0 };
}

export type PaginatedResponseLike<T> =
  | T[]
  | {
      results: T[];
      offset?: number;
      limit?: number;
      totalItems?: number;
      totalPages?: number;
      page?: number;
      pageSize?: number;
      total?: number;
    }
  | {
      data: T[];
      page?: number;
      pageSize?: number;
      total?: number;
      totalPages?: number;
      offset?: number;
      limit?: number;
      totalItems?: number;
    }
  | {
      data: {
        results?: T[];
        data?: T[];
        offset?: number;
        limit?: number;
        totalItems?: number;
        totalPages?: number;
        page?: number;
        pageSize?: number;
        total?: number;
      };
      offset?: number;
      limit?: number;
      totalItems?: number;
      totalPages?: number;
      page?: number;
      pageSize?: number;
      total?: number;
    }
  | Record<string, unknown>
  | unknown;
