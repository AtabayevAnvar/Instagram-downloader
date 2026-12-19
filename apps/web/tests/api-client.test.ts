import { describe, it, expect } from "vitest";
import { resolveApiUrl } from "../src/lib/api-client";

describe("API Client URL Resolution", () => {
  it("should resolve relative /api/v1/downloads paths against API origin", () => {
    const resolved = resolveApiUrl("/api/v1/downloads/abc123");
    expect(resolved).toBe("http://localhost:4000/api/v1/downloads/abc123");
  });

  it("should preserve absolute URLs unchanged", () => {
    const absolute = "https://api.instasave.app/api/v1/downloads/xyz";
    expect(resolveApiUrl(absolute)).toBe(absolute);
  });
});
