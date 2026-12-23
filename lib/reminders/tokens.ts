/**
 * Signed links in emails: base64url(JSON) + "." + HMAC-SHA256 (EMAIL_ACTION_SECRET).
 * A token only ever names one action, for one person: it can't be widened or reused for something else.
 * Pure (the secret is passed in) so it's unit tested; the server passes process.env.EMAIL_ACTION_SECRET.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

/** "Mark as paid" / "Snooze 3 days" links work for 7 days. */
export const ACTION_TTL_SECONDS = 7 * 24 * 60 * 60;

export type ActionToken = { a: "paid" | "snooze"; p: string; u: string; w: string; exp: number };
/** Unsubscribe links never expire (people find old emails) and only change email settings. */
export type UnsubToken = { a: "unsub"; u: string; w: string; t: "payments" | "all" };
export type Token = ActionToken | UnsubToken;

const b64 = (s: string) => Buffer.from(s).toString("base64url");
const sign = (body: string, secret: string) => createHmac("sha256", secret).update(body).digest("base64url");

export function signToken(payload: Token, secret: string): string {
  if (!secret || secret.length < 16) throw new Error("EMAIL_ACTION_SECRET must be at least 16 characters.");
  const body = b64(JSON.stringify(payload));
  return `${body}.${sign(body, secret)}`;
}

const ID = /^[a-f0-9]{24}$/;
const USER = /^[A-Za-z0-9_-]{1,64}$/;

/** The payload if the signature is right, the shape is right and it hasn't expired; otherwise null. */
export function verifyToken(token: string | undefined | null, secret: string, nowSeconds = Math.floor(Date.now() / 1000)): Token | null {
  if (!token || !secret || token.length > 1000) return null;
  const [body, mac, extra] = token.split(".");
  if (!body || !mac || extra !== undefined) return null;
  const expected = Buffer.from(sign(body, secret));
  const given = Buffer.from(mac);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  let t: unknown;
  try {
    t = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (!t || typeof t !== "object") return null;
  const o = t as Record<string, unknown>;
  if (typeof o.u !== "string" || !USER.test(o.u) || typeof o.w !== "string" || !ID.test(o.w)) return null;
  if (o.a === "unsub") return o.t === "payments" || o.t === "all" ? { a: "unsub", u: o.u, w: o.w, t: o.t } : null;
  if (o.a === "paid" || o.a === "snooze") {
    if (typeof o.p !== "string" || !ID.test(o.p) || typeof o.exp !== "number" || o.exp < nowSeconds) return null;
    return { a: o.a, p: o.p, u: o.u, w: o.w, exp: o.exp };
  }
  return null;
}
