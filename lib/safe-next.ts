const AUTH_PAGES = ["/sign-in", "/register", "/forgot-password", "/reset-password"];

/** Only allow same-site relative paths after sign-in (stops open redirects). Pure, unit tested. */
export function safeNext(next: string | undefined, fallback = "/home"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  if (AUTH_PAGES.some((p) => next.startsWith(p)) || next.startsWith("/api/")) return fallback;
  return next;
}
