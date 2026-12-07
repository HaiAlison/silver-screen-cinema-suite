import { describe, expect, it, vi, beforeEach } from "vitest";
import type { AxiosResponse, InternalAxiosRequestConfig } from "axios";
import { apiClient, axiosInstance, ApiError, normalizePage } from "@/services/api.client";

const mockConfig = {} as InternalAxiosRequestConfig;

function createMockResponse<T>(data: T, status = 200, statusText = "OK"): AxiosResponse<T> {
  return {
    data,
    status,
    statusText,
    headers: {},
    config: mockConfig,
  };
}

describe("apiClient and axiosInstance", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("has correct default configuration on axiosInstance", () => {
    expect(axiosInstance.defaults.timeout).toBe(15_000);
    expect(axiosInstance.defaults.headers["Content-Type"]).toBe("application/json");
  });

  it("handles successful GET request and returns data", async () => {
    const mockData = { id: "1", title: "Inception" };
    vi.spyOn(axiosInstance, "get").mockResolvedValueOnce(createMockResponse(mockData));

    const result = await apiClient.get<typeof mockData>("/movies/1");
    expect(result).toEqual(mockData);
    expect(axiosInstance.get).toHaveBeenCalledWith("/movies/1", {
      params: undefined,
      signal: undefined,
    });
  });

  it("serializes query parameters correctly in GET requests", async () => {
    const mockData = [{ id: "1" }];
    vi.spyOn(axiosInstance, "get").mockResolvedValueOnce(createMockResponse(mockData));

    const params = { page: 1, search: "Dune", empty: "", nullVal: null, undef: undefined };
    const result = await apiClient.get<typeof mockData>("/movies", params);
    expect(result).toEqual(mockData);
    expect(axiosInstance.get).toHaveBeenCalledWith("/movies", { params, signal: undefined });
  });

  it("handles successful POST request and returns data", async () => {
    const payload = { title: "Interstellar" };
    const responseData = { id: "2", ...payload };
    vi.spyOn(axiosInstance, "post").mockResolvedValueOnce(
      createMockResponse(responseData, 201, "Created"),
    );

    const result = await apiClient.post<typeof responseData>("/movies", payload);
    expect(result).toEqual(responseData);
    expect(axiosInstance.post).toHaveBeenCalledWith("/movies", payload, undefined);
  });

  it("handles successful PUT request and returns data", async () => {
    const payload = { title: "Oppenheimer Updated" };
    const responseData = { id: "3", ...payload };
    vi.spyOn(axiosInstance, "put").mockResolvedValueOnce(createMockResponse(responseData));

    const result = await apiClient.put<typeof responseData>("/movies/3", payload);
    expect(result).toEqual(responseData);
    expect(axiosInstance.put).toHaveBeenCalledWith("/movies/3", payload, undefined);
  });

  it("handles successful PATCH request and returns data", async () => {
    const payload = { title: "Tenet" };
    const responseData = { id: "4", ...payload };
    vi.spyOn(axiosInstance, "patch").mockResolvedValueOnce(createMockResponse(responseData));

    const result = await apiClient.patch<typeof responseData>("/movies/4", payload);
    expect(result).toEqual(responseData);
    expect(axiosInstance.patch).toHaveBeenCalledWith("/movies/4", payload, undefined);
  });

  it("handles successful DELETE request", async () => {
    vi.spyOn(axiosInstance, "delete").mockResolvedValueOnce(
      createMockResponse(undefined, 204, "No Content"),
    );

    const result = await apiClient.delete("/movies/1");
    expect(result).toBeUndefined();
    expect(axiosInstance.delete).toHaveBeenCalledWith("/movies/1", undefined);
  });
});

describe("normalizePage helper", () => {
  it("normalizes array responses", () => {
    const items = [{ id: "1" }, { id: "2" }];
    const normalized = normalizePage(items, 1, 10);
    expect(normalized).toEqual({
      results: items,
      offset: 1,
      limit: 10,
      totalItems: 2,
      totalPages: 1,
    });
  });

  it("normalizes object paginated responses", () => {
    const paginated = {
      data: [{ id: "1" }],
      page: 2,
      pageSize: 5,
      total: 10,
      totalPages: 2,
    };
    const normalized = normalizePage(paginated, 1, 20);
    expect(normalized).toEqual({
      results: paginated.data,
      offset: 2,
      limit: 5,
      totalItems: 10,
      totalPages: 2,
    });
  });

  it("handles empty or invalid responses", () => {
    expect(normalizePage(null as unknown as { data: [] })).toEqual({
      results: [],
      offset: 1,
      limit: 20,
      totalItems: 0,
      totalPages: 0,
    });
  });
});

interface InterceptorHandler {
  fulfilled: (response: AxiosResponse) => AxiosResponse;
  rejected: (error: unknown) => Promise<never>;
}

describe("Response interceptors", () => {
  it("converts 204 empty string response data to undefined", () => {
    const handler = (
      axiosInstance.interceptors.response as unknown as { handlers: InterceptorHandler[] }
    ).handlers[0];
    const response = { status: 204, data: "" } as AxiosResponse;
    const transformed = handler.fulfilled(response);
    expect(transformed.data).toBeUndefined();
  });

  it("transforms 4xx/5xx Axios errors with message and code into ApiError", async () => {
    const handler = (
      axiosInstance.interceptors.response as unknown as { handlers: InterceptorHandler[] }
    ).handlers[0];
    const axiosError = {
      isAxiosError: true,
      response: {
        status: 400,
        data: { message: "Invalid payload", code: "VALIDATION_FAILED" },
      },
    };

    await expect(handler.rejected(axiosError)).rejects.toMatchObject({
      name: "ApiError",
      message: "Invalid payload",
      status: 400,
      code: "VALIDATION_FAILED",
      details: { message: "Invalid payload", code: "VALIDATION_FAILED" },
    });
  });

  it("handles timeout error and transforms to ApiError with status 408", async () => {
    const handler = (
      axiosInstance.interceptors.response as unknown as { handlers: InterceptorHandler[] }
    ).handlers[0];
    const timeoutError = {
      isAxiosError: true,
      code: "ECONNABORTED",
      message: "timeout of 15000ms exceeded",
    };

    await expect(handler.rejected(timeoutError)).rejects.toMatchObject({
      name: "ApiError",
      message: "The request timed out. Please try again.",
      status: 408,
    });
  });

  it("handles network error without response as status 0 ApiError", async () => {
    const handler = (
      axiosInstance.interceptors.response as unknown as { handlers: InterceptorHandler[] }
    ).handlers[0];
    const networkError = {
      isAxiosError: true,
      message: "Network Error",
    };

    await expect(handler.rejected(networkError)).rejects.toMatchObject({
      name: "ApiError",
      message: "Network Error",
      status: 0,
    });
  });
});

describe("ApiError class", () => {
  it("correctly sets fields", () => {
    const error = new ApiError({
      message: "Not found",
      status: 404,
      code: "RESOURCE_NOT_FOUND",
      details: { resource: "Movie" },
    });

    expect(error.name).toBe("ApiError");
    expect(error.message).toBe("Not found");
    expect(error.status).toBe(404);
    expect(error.code).toBe("RESOURCE_NOT_FOUND");
    expect(error.details).toEqual({ resource: "Movie" });
  });
});

describe("normalizePage", () => {
  it("normalizes array responses correctly", () => {
    const items = [{ id: "1" }, { id: "2" }];
    const result = normalizePage(items, 1, 10);

    expect(result).toEqual({
      results: items,
      offset: 1,
      limit: 10,
      totalItems: 2,
      totalPages: 1,
    });
  });

  it("normalizes backend responses with results, offset, limit, totalItems, totalPages", () => {
    const response = {
      results: [
        {
          id: "061695c0-a7b0-4338-a6ea-54c73d8fa506",
          name: "Avengers: Endgame",
          duration: 181,
        },
      ],
      offset: 1,
      limit: 25,
      totalItems: 5,
      totalPages: 1,
    };

    const result = normalizePage(response);

    expect(result).toEqual({
      results: response.results,
      offset: 1,
      limit: 25,
      totalItems: 5,
      totalPages: 1,
    });
  });

  it("normalizes responses with standard data and total fields", () => {
    const response = {
      data: [{ id: "1" }],
      page: 2,
      pageSize: 10,
      total: 20,
      totalPages: 2,
    };

    const result = normalizePage(response);

    expect(result).toEqual({
      results: response.data,
      offset: 2,
      limit: 10,
      totalItems: 20,
      totalPages: 2,
    });
  });

  it("normalizes nested data wrapper responses with results", () => {
    const response = {
      data: {
        results: [{ id: "movie-1" }],
        offset: 1,
        limit: 10,
        totalItems: 1,
        totalPages: 1,
      },
    };

    const result = normalizePage(response);

    expect(result).toEqual({
      results: [{ id: "movie-1" }],
      offset: 1,
      limit: 10,
      totalItems: 1,
      totalPages: 1,
    });
  });

  it("handles null or invalid responses gracefully", () => {
    expect(normalizePage(null, 1, 20)).toEqual({
      results: [],
      offset: 1,
      limit: 20,
      totalItems: 0,
      totalPages: 0,
    });
  });
});
