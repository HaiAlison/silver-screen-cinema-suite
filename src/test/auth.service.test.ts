import { describe, expect, it, vi, beforeEach } from "vitest";
import { authService, REFRESH_TOKEN_COOKIE } from "@/services/auth.service";
import { api } from "@/services/api";
import { getCookie } from "@/lib/cookies";
import type { SystemUser } from "@/types";

describe("authService", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    authService.clearRefreshTokenCookie();
  });

  const mockUser: SystemUser = {
    id: "user-1",
    name: "Admin User",
    email: "admin@cinema.com",
    role: "SYSTEM_ADMIN",
    status: "ACTIVE",
    lastLogin: new Date().toISOString(),
    linkedEmployeeId: null,
  };

  it("stores refresh_token in cookies and session in localStorage on successful login", async () => {
    const mockResponse = {
      accessToken: "mock-access-token-123",
      refreshToken: "mock-refresh-token-456",
      user: mockUser,
    };

    vi.spyOn(api, "post").mockResolvedValueOnce(mockResponse);

    const result = await authService.login({
      email: "admin@cinema.com",
      password: "password123",
    });

    expect(result).toEqual(mockResponse);
    expect(authService.getStoredToken()).toBe("mock-access-token-123");
    expect(authService.getStoredUser()).toEqual(mockUser);

    // Verify refresh_token inside cookies
    const cookieToken = getCookie(REFRESH_TOKEN_COOKIE);
    expect(cookieToken).toBe("mock-refresh-token-456");
    expect(authService.getStoredRefreshToken()).toBe("mock-refresh-token-456");
  });

  it("handles snake_case refresh_token property", async () => {
    const mockResponse = {
      accessToken: "mock-access-token-snake",
      refresh_token: "mock-refresh-token-snake-789",
      user: mockUser,
    };

    vi.spyOn(api, "post").mockResolvedValueOnce(mockResponse);

    await authService.login({
      email: "admin@cinema.com",
      password: "password123",
    });

    expect(authService.getStoredRefreshToken()).toBe("mock-refresh-token-snake-789");
  });

  it("clears localStorage and refresh_token cookie on logout", async () => {
    authService.setSession("access-123", mockUser, "refresh-456");
    expect(authService.getStoredToken()).toBe("access-123");
    expect(authService.getStoredRefreshToken()).toBe("refresh-456");

    vi.spyOn(api, "post").mockResolvedValueOnce({});
    await authService.logout();

    expect(authService.getStoredToken()).toBeNull();
    expect(authService.getStoredUser()).toBeNull();
    expect(authService.getStoredRefreshToken()).toBeNull();
  });
});
