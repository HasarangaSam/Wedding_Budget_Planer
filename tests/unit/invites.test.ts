import { describe, expect, it } from "vitest";
import { hashInviteToken, inviteState, looksLikeInviteToken, newInviteToken, sameEmail } from "@/lib/invites";
import { inviteSchema } from "@/lib/validation/sharing";

describe("invite tokens", () => {
  it("are long, random and stored only as a hash", () => {
    const a = newInviteToken();
    expect(looksLikeInviteToken(a)).toBe(true);
    expect(a).not.toBe(newInviteToken());
    expect(hashInviteToken(a)).toMatch(/^[a-f0-9]{64}$/);
    expect(hashInviteToken(a)).toBe(hashInviteToken(a));
    expect(looksLikeInviteToken("../../etc")).toBe(false);
  });

  it("can be used once, before they expire, unless revoked", () => {
    const now = new Date("2026-12-23T10:00:00Z");
    const later = new Date("2026-12-30T10:00:00Z");
    expect(inviteState({ expiresAt: later }, now)).toBe("ok");
    expect(inviteState({ expiresAt: now }, now)).toBe("expired");
    expect(inviteState({ expiresAt: later, acceptedAt: now }, now)).toBe("used");
    expect(inviteState({ expiresAt: later, revokedAt: now }, now)).toBe("revoked");
  });

  it("compares emails without case or spaces", () => {
    expect(sameEmail(" Kasun@Example.test", "kasun@example.test ")).toBe(true);
    expect(sameEmail("kasun@example.test", "kasun2@example.test")).toBe(false);
  });
});

describe("inviteSchema", () => {
  it("cleans the email and needs a role", () => {
    expect(inviteSchema.parse({ email: "  Amma@Example.TEST ", role: "viewer", side: "bride" })).toEqual({ email: "amma@example.test", role: "viewer", side: "bride" });
    expect(inviteSchema.safeParse({ email: "not-an-email", role: "viewer" }).success).toBe(false);
    expect(inviteSchema.safeParse({ email: "a@b.co", role: "owner" }).success).toBe(false);
  });
});
