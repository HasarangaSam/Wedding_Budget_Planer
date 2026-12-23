import { applyUnsubscribe } from "@/lib/reminders/email-links";

/**
 * One-click unsubscribe (RFC 8058). Mail apps POST here from the List-Unsubscribe header.
 * Only POST changes anything; opening the link in a browser goes to the confirm page instead.
 */
export async function POST(request: Request) {
  const t = new URL(request.url).searchParams.get("t") ?? undefined;
  const result = await applyUnsubscribe(t);
  return new Response(result.state === "invalid" ? "Invalid link" : "Unsubscribed", { status: result.state === "invalid" ? 400 : 200 });
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  return Response.redirect(new URL(`/email/unsubscribe?t=${encodeURIComponent(url.searchParams.get("t") ?? "")}`, url), 303);
}
