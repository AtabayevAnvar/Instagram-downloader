import { describe, it, expect } from "vitest";
import { isPrivateOrReservedIp } from "../security/ssrf-protection.js";

describe("SSRF & Internal IP Protection", () => {
  it("should flag loopback IP (127.0.0.1) as private/reserved", () => {
    expect(isPrivateOrReservedIp("127.0.0.1")).toBe(true);
    expect(isPrivateOrReservedIp("127.255.0.1")).toBe(true);
  });

  it("should flag AWS/GCP cloud metadata IP (169.254.169.254) as private/reserved", () => {
    expect(isPrivateOrReservedIp("169.254.169.254")).toBe(true);
  });

  it("should flag RFC 1918 private ranges as private", () => {
    expect(isPrivateOrReservedIp("10.0.0.1")).toBe(true);
    expect(isPrivateOrReservedIp("172.16.0.1")).toBe(true);
    expect(isPrivateOrReservedIp("172.31.255.255")).toBe(true);
    expect(isPrivateOrReservedIp("192.168.1.1")).toBe(true);
  });

  it("should flag IPv6 loopback as private", () => {
    expect(isPrivateOrReservedIp("::1")).toBe(true);
  });

  it("should allow valid public IP addresses", () => {
    expect(isPrivateOrReservedIp("8.8.8.8")).toBe(false);
    expect(isPrivateOrReservedIp("1.1.1.1")).toBe(false);
    expect(isPrivateOrReservedIp("157.240.241.174")).toBe(false); // Instagram CDN sample
  });
});
