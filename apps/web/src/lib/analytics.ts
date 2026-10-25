/**
 * Privacy-friendly anonymous aggregate client-side analytics helper
 * Does not track IP, cookies, or personal identifiers.
 */
export function trackEvent(name: string, properties: Record<string, any> = {}) {
  if (typeof window === "undefined") return;

  // In production, dispatch to privacy-focused analytics (e.g. Plausible, Umami, or internal aggregate API)
  if (process.env.NODE_ENV === "development") {
    // console.debug(`[Analytics] ${name}:`, properties);
  }
}
