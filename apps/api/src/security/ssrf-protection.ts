import dns from "node:dns/promises";
import net from "node:net";

export class SsrfSecurityError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SsrfSecurityError";
  }
}

/**
 * Checks if an IPv4 or IPv6 address belongs to private/internal/cloud metadata ranges
 */
export function isPrivateOrReservedIp(ip: string): boolean {
  if (!net.isIP(ip)) {
    return true; // Not a valid IP -> unsafe
  }

  // IPv4 checks
  if (net.isIPv4(ip)) {
    const parts = ip.split(".").map(Number);
    const [b0, b1] = parts;

    // Loopback: 127.0.0.0/8
    if (b0 === 127) return true;

    // Current network / 0.0.0.0/8
    if (b0 === 0) return true;

    // RFC 1918 Private Ranges
    // 10.0.0.0/8
    if (b0 === 10) return true;
    // 172.16.0.0/12 (172.16 - 172.31)
    if (b0 === 172 && b1 >= 16 && b1 <= 31) return true;
    // 192.168.0.0/16
    if (b0 === 192 && b1 === 168) return true;

    // Link-local / Cloud Metadata: 169.254.0.0/16 (e.g. AWS 169.254.169.254)
    if (b0 === 169 && b1 === 254) return true;

    // Carrier-grade NAT: 100.64.0.0/10
    if (b0 === 100 && b1 >= 64 && b1 <= 127) return true;

    // Multicast & Reserved: 224.0.0.0/4 & 240.0.0.0/4
    if (b0 >= 224) return true;

    // Broadcast: 255.255.255.255
    if (ip === "255.255.255.255") return true;

    return false;
  }

  // IPv6 checks
  const lower = ip.toLowerCase();
  // Loopback
  if (lower === "::1" || lower === "0:0:0:0:0:0:0:1") return true;
  // Unspecified
  if (lower === "::" || lower === "0:0:0:0:0:0:0:0") return true;
  // Unique local addresses (fc00::/7)
  if (lower.startsWith("fc") || lower.startsWith("fd")) return true;
  // Link-local (fe80::/10)
  if (lower.startsWith("fe8") || lower.startsWith("fe9") || lower.startsWith("fea") || lower.startsWith("feb")) return true;

  // IPv4 mapped IPv6 (e.g. ::ffff:127.0.0.1)
  if (lower.startsWith("::ffff:")) {
    const v4part = lower.replace("::ffff:", "");
    return isPrivateOrReservedIp(v4part);
  }

  return false;
}

/**
 * Resolves a hostname and verifies that none of its IP addresses point to private networks
 */
export async function verifyHostSafe(hostname: string): Promise<string[]> {
  // If hostname is directly an IP
  if (net.isIP(hostname)) {
    if (isPrivateOrReservedIp(hostname)) {
      throw new SsrfSecurityError(`Xavfli yoki ichki IP manzilga ulanish taqiqlangan: ${hostname}`);
    }
    return [hostname];
  }

  try {
    const addresses = await dns.lookup(hostname, { all: true });
    if (!addresses || addresses.length === 0) {
      throw new SsrfSecurityError(`Domen IP manzilini aniqlab bo'lmadi: ${hostname}`);
    }

    for (const addr of addresses) {
      if (isPrivateOrReservedIp(addr.address)) {
        throw new SsrfSecurityError(`SSRF xavfi: Domen ichki manzilga yo'naltirilgan: ${hostname} -> ${addr.address}`);
      }
    }

    return addresses.map((a) => a.address);
  } catch (err: any) {
    if (err instanceof SsrfSecurityError) throw err;
    throw new SsrfSecurityError(`DNS tekshiruvi muvaffaqiyatsiz: ${err?.message || hostname}`);
  }
}
