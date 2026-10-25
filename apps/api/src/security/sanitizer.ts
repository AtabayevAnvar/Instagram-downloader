import path from "node:path";

/**
 * Sanitizes a filename to protect against Path Traversal and ZIP-Slip attacks
 */
export function sanitizeFilename(filename: string, defaultExt: string = "mp4"): string {
  if (!filename || typeof filename !== "string") {
    return `instasave_${Date.now()}.${defaultExt}`;
  }

  // Remove control characters, path separators, null bytes
  let clean = filename
    .replace(/[\0\x00-\x1f\x7f]/g, "")
    .replace(/[\\/?:*"><|]/g, "_")
    .replace(/\.\.+/g, ".")
    .trim();

  // Remove leading periods
  clean = clean.replace(/^\.+/, "");

  if (!clean || clean === "." || clean === "..") {
    clean = `instasave_${Date.now()}.${defaultExt}`;
  }

  // Enforce reasonable length
  if (clean.length > 100) {
    const ext = path.extname(clean) || `.${defaultExt}`;
    clean = clean.substring(0, 95) + ext;
  }

  return clean;
}

/**
 * Builds RFC 6266 / RFC 5987 compliant Content-Disposition header
 */
export function buildContentDisposition(filename: string): string {
  const sanitized = sanitizeFilename(filename);
  const asciiFallback = sanitized.replace(/[^\x20-\x7E]/g, "_");
  const encodedUtf8 = encodeURIComponent(sanitized);

  return `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encodedUtf8}`;
}
