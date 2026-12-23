import { describe, expect, it } from "vitest";
import { signToken, verifyToken, type ActionToken } from "@/lib/reminders/tokens";

const secret = "test-secret-at-least-16-chars";
const now = 1_800_000_000;
const paid: ActionToken = { a: "paid", p: "6b2b57018c9d0f5f3170c8fb", u: "6b2b5701aaaa", w: "6b2b57018c9d0f5f3170c8e7", exp: now + 60 };

describe("email link tokens", () => {
  it("round-trips an action and an unsubscribe", () => {
    expect(verifyToken(signToken(paid, secret), secret, now)).toEqual(paid);
    const unsub = { a: "unsub" as const, u: "u1", w: paid.w, t: "all" as const };
    expect(verifyToken(signToken(unsub, secret), secret, now)).toEqual(unsub);
  });

  it("rejects expired action links, but unsubscribe links never expire", () => {
    expect(verifyToken(signToken(paid, secret), secret, now + 61)).toBeNull();
    const unsub = signToken({ a: "unsub", u: "u1", w: paid.w, t: "payments" }, secret);
    expect(verifyToken(unsub, secret, now + 10 ** 8)).not.toBeNull();
  });

  it("rejects tampering, another secret and junk", () => {
    const token = signToken(paid, secret);
    const [body, mac] = token.split(".");
    const forged = Buffer.from(JSON.stringify({ ...paid, p: "6b2b57018c9d0f5f3170c8ff" })).toString("base64url");
    expect(verifyToken(`${forged}.${mac}`, secret, now)).toBeNull();
    expect(verifyToken(token, "another-secret-of-16-chars", now)).toBeNull();
    expect(verifyToken(`${body}.${mac}.x`, secret, now)).toBeNull();
    expect(verifyToken("nonsense", secret, now)).toBeNull();
    expect(verifyToken("", secret, now)).toBeNull();
  });

  it("refuses unknown actions and bad ids even when signed", () => {
    expect(verifyToken(signToken({ ...paid, a: "delete" } as unknown as ActionToken, secret), secret, now)).toBeNull();
    expect(verifyToken(signToken({ ...paid, p: "../x" }, secret), secret, now)).toBeNull();
  });

  it("won't sign with a missing or short secret", () => {
    expect(() => signToken(paid, "")).toThrow();
    expect(() => signToken(paid, "short")).toThrow();
  });
});
