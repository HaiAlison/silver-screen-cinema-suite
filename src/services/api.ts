import axios, {
  type AxiosError,
  type AxiosInstance,
  type AxiosRequestConfig,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from "axios";
import { authService } from "./auth.service";

const BASE_URL = import.meta.env.VITE_API_BASE_URL || "";
export const axiosInstance: AxiosInstance = axios.create({
  baseURL: BASE_URL.replace(/\/+$/, ""),
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
});

interface CustomAxiosRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

/**
 * Remove empty, undefined, null, or placeholder ("ALL") parameters from query object
 * so they do not appear in the outgoing URL query string.
 */
export function cleanQueryParams(params: unknown): Record<string, unknown> | undefined {
  if (!params || typeof params !== "object") return undefined;

  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(params as Record<string, unknown>)) {
    if (value === undefined || value === null) {
      continue;
    }

    if (typeof value === "string") {
      const trimmed = value.trim();
      // Drop empty strings or placeholder "ALL"
      if (trimmed === "" || trimmed.toUpperCase() === "ALL") {
        continue;
      }
      cleaned[key] = trimmed;
    } else if (Array.isArray(value)) {
      const filtered = value.filter(
        (v) => v !== undefined && v !== null && v !== "" && v !== "ALL",
      );
      if (filtered.length > 0) {
        cleaned[key] = filtered;
      }
    } else {
      cleaned[key] = value;
    }
  }

  return Object.keys(cleaned).length > 0 ? cleaned : undefined;
}

/**
 * Adds the session to every request of `instance`: attaches `Authorization: Bearer <accessToken>`
 * and, on a 401, refreshes the token once and replays the request. Register it before any
 * response interceptor that reshapes errors, since the refresh needs the raw AxiosError.
 */
export function withAuth(instance: AxiosInstance): AxiosInstance {
  instance.interceptors.request.use(
    (config: InternalAxiosRequestConfig) => {
      const token = authService.getStoredToken();
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    },
    (error: AxiosError) => Promise.reject(error),
  );

  // Response Interceptor: Xử lý 401 & gọi refresh token qua cookie / body
  instance.interceptors.response.use(
    (response: AxiosResponse) => response,
    async (error: AxiosError) => {
      const originalRequest = error.config as CustomAxiosRequestConfig | undefined;

      if (!originalRequest) {
        return Promise.reject(error);
      }

      const ignoredPaths = ["/auth/login", "/auth/refresh", "/auth/mfa/verify-login"];
      const isIgnoredPath = ignoredPaths.some((path) => originalRequest.url?.includes(path));

      if (error.response?.status === 401 && !originalRequest._retry && !isIgnoredPath) {
        originalRequest._retry = true;

        try {
          // Backend nhận refreshToken qua HTTP cookie hoặc payload
          const storedRefreshToken = authService.getStoredRefreshToken();
          const refreshResponse = await instance.post<{
            accessToken?: string;
            refreshToken?: string;
            refresh_token?: string;
            data?: {
              accessToken?: string;
              access_token?: string;
              refreshToken?: string;
              refresh_token?: string;
            };
          }>("/auth/refresh", {
            refreshToken: storedRefreshToken,
            refresh_token: storedRefreshToken,
          });

          const newAccessToken =
            refreshResponse.data?.accessToken ||
            refreshResponse.data?.data?.accessToken ||
            refreshResponse.data?.data?.access_token;

          if (!newAccessToken) {
            throw new Error("No access token returned from refresh endpoint");
          }

          const newRefreshToken =
            refreshResponse.data?.refreshToken ||
            refreshResponse.data?.refresh_token ||
            refreshResponse.data?.data?.refreshToken ||
            refreshResponse.data?.data?.refresh_token;

          const currentUser = authService.getStoredUser();
          if (currentUser) {
            authService.setSession(
              newAccessToken,
              currentUser,
              newRefreshToken || storedRefreshToken || undefined,
            );
          } else if (newRefreshToken) {
            authService.setRefreshTokenCookie(newRefreshToken);
          }

          if (originalRequest.headers) {
            originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
          }

          return instance(originalRequest);
        } catch (refreshError) {
          authService.clearSession();
          if (typeof window !== "undefined") {
            window.location.href = "/login";
          }
          return Promise.reject(refreshError);
        }
      }

      return Promise.reject(error);
    },
  );

  return instance;
}

withAuth(axiosInstance);

// Loại bỏ empty/ALL params
axiosInstance.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (config.params) {
    config.params = cleanQueryParams(config.params);
  }
  return config;
});

// Generic API methods: GET, POST, PUT, PATCH, DELETE
export const api = {
  get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    return axiosInstance.get<T>(url, config).then((res) => res.data);
  },
  post<T, D = unknown>(url: string, data?: D, config?: AxiosRequestConfig): Promise<T> {
    return axiosInstance.post<T>(url, data, config).then((res) => res.data);
  },
  put<T, D = unknown>(url: string, data?: D, config?: AxiosRequestConfig): Promise<T> {
    return axiosInstance.put<T>(url, data, config).then((res) => res.data);
  },
  patch<T, D = unknown>(url: string, data?: D, config?: AxiosRequestConfig): Promise<T> {
    return axiosInstance.patch<T>(url, data, config).then((res) => res.data);
  },
  delete<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    return axiosInstance.delete<T>(url, config).then((res) => res.data);
  },
};

export default api;
