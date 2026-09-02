/** Only same-origin relative paths. Blocks open redirects. */
export function safeCallbackUrl(raw: string | null | undefined, fallback = "/profile"): string {
  if (!raw) return fallback;
  let path = raw;
  try {
    path = decodeURIComponent(raw);
  } catch {
    return fallback;
  }
  if (!path.startsWith("/") || path.startsWith("//") || path.startsWith("/\\")) {
    return fallback;
  }
  if (path.startsWith("/login") || path.startsWith("/register") || path.startsWith("/api")) {
    return fallback;
  }
  return path;
}

export function loginWithCallback(next?: string): string {
  const dest =
    next ??
    (typeof window !== "undefined" ? window.location.pathname + window.location.search : "/profile");
  return `/login?callbackUrl=${encodeURIComponent(safeCallbackUrl(dest))}`;
}
