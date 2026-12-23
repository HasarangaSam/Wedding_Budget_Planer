/** Only allow same-site relative paths after sign-in (stops open redirects). Pure, unit tested. */
export function safeNext(next: string | undefined, fallback = "/home"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  if (next.startsWith("/sign-in") || next.startsWith("/api/")) return fallback;
  return next;
}
