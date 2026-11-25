import { describe, expect, it, beforeEach } from "vitest";
import { setCookie, getCookie, deleteCookie } from "@/lib/cookies";

describe("Cookie utilities", () => {
  beforeEach(() => {
    // Clear all cookies
    const cookies = document.cookie.split(";");
    for (const cookie of cookies) {
      const eqPos = cookie.indexOf("=");
      const name = eqPos > -1 ? cookie.substring(0, eqPos).trim() : cookie.trim();
      if (name) {
        document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/`;
      }
    }
  });

  it("sets and gets a cookie correctly", () => {
    setCookie("refresh_token", "sample_refresh_token_123");
    const retrieved = getCookie("refresh_token");
    expect(retrieved).toBe("sample_refresh_token_123");
  });

  it("returns null for non-existent cookie", () => {
    expect(getCookie("non_existent")).toBeNull();
  });

  it("handles complex or special character cookie values with encoding", () => {
    const specialVal = "token_with_symbols!@#$%^&*()_+=/";
    setCookie("refresh_token", specialVal);
    expect(getCookie("refresh_token")).toBe(specialVal);
  });

  it("deletes a cookie correctly", () => {
    setCookie("refresh_token", "will_be_deleted");
    expect(getCookie("refresh_token")).toBe("will_be_deleted");

    deleteCookie("refresh_token");
    expect(getCookie("refresh_token")).toBeNull();
  });
});
