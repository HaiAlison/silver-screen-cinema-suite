import type { ApiErrorBody } from "@/types/common.types";

const DEFAULT_API_BASE_URL = "http://localhost:3000/api";
const REQUEST_TIMEOUT_MS = 15_000;

export class ApiError extends Error implements ApiErrorBody {
  readonly status: number;
  readonly code?: string;
  readonly details?: unknown;

  constructor(error: ApiErrorBody) {
    super(error.message);
    this.name = "ApiError";
    this.status = error.status;
    this.code = error.code;
    this.details = error.details;
  }
}

function getBaseUrl(): string {
  return (import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL).replace(/\/$/, "");
}

function toQueryString(params?: object): string {
  if (!params) return "";
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") query.set(key, String(value));
  }
  const value = query.toString();
  return value ? `?${value}` : "";
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(`${getBaseUrl()}${path}`, {
      ...init,
      signal: init.signal ?? controller.signal,
      headers: { "Content-Type": "application/json", ...init.headers },
    });
    const contentType = response.headers.get("content-type") ?? "";
    const body: unknown = response.status === 204
      ? undefined
      : contentType.includes("application/json")
        ? await response.json()
        : await response.text();

    if (!response.ok) {
      const message =
        typeof body === "object" && body !== null && "message" in body && typeof body.message === "string"
          ? body.message
          : typeof body === "string" && body.length > 0
            ? body
            : `Request failed (${response.status})`;
      const code = typeof body === "object" && body !== null && "code" in body && typeof body.code === "string" ? body.code : undefined;
      throw new ApiError({ message, status: response.status, code, details: body });
    }

    return body as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error instanceof Error && error.name === "AbortError") {
      throw new ApiError({ message: "The request timed out. Please try again.", status: 408 });
    }
    throw new ApiError({
      message: error instanceof Error ? error.message : "Unable to connect to the cinema service.",
      status: 0,
    });
  } finally {
    clearTimeout(timeoutId);
  }
}

export const apiClient = {
  get: <T>(path: string, params?: object, signal?: AbortSignal) =>
    request<T>(`${path}${toQueryString(params)}`, { method: "GET", signal }),
  post: <T>(path: string, payload?: unknown) =>
    request<T>(path, { method: "POST", body: JSON.stringify(payload ?? {}) }),
  put: <T>(path: string, payload: unknown) =>
    request<T>(path, { method: "PUT", body: JSON.stringify(payload) }),
  patch: <T>(path: string, payload: unknown) =>
    request<T>(path, { method: "PATCH", body: JSON.stringify(payload) }),
  delete: (path: string) => request<void>(path, { method: "DELETE" }),
};

export function normalizePage<T>(response: PaginatedResponseLike<T>, page = 1, pageSize = 20) {
  if (Array.isArray(response)) {
    return { data: response, page, pageSize, total: response.length, totalPages: Math.ceil(response.length / pageSize) };
  }
  if (response && typeof response === "object" && "data" in response && Array.isArray(response.data)) {
    return {
      data: response.data,
      page: response.page ?? page,
      pageSize: response.pageSize ?? pageSize,
      total: response.total ?? response.data.length,
      totalPages: response.totalPages ?? Math.ceil((response.total ?? response.data.length) / pageSize),
    };
  }
  return { data: [], page, pageSize, total: 0, totalPages: 0 };
}

type PaginatedResponseLike<T> = T[] | {
  data: T[];
  page?: number;
  pageSize?: number;
  total?: number;
  totalPages?: number;
};