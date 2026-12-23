import { describe, expect, it } from "vitest";
import { activityHref, activityText, whenAgo } from "@/lib/activity-text";

const row = (verb: string, extra: Partial<{ amountCents: number; type: string }> = {}) => ({
  verb,
  actor: "Nimali",
  subject: { type: extra.type ?? "payment", id: "abc", label: "Shiran Photography · Balance" },
  amountCents: extra.amountCents,
});

describe("activityText", () => {
  it("says who did what, with Rs. amounts", () => {
    expect(activityText(row("payment.created", { amountCents: 4_500_000 }))).toBe("Nimali added Rs. 45,000 for Shiran Photography · Balance");
    expect(activityText(row("payment.paid", { amountCents: 15_000_000 }))).toBe("Nimali marked Rs. 150,000 paid · Shiran Photography · Balance");
    expect(activityText(row("vendor.created", { type: "vendor" }))).toMatch(/^Nimali added a vendor: /);
    expect(activityText(row("attachment.added", { type: "attachment" }))).toMatch(/^Nimali saved proof: /);
    expect(activityText(row("something.new"))).toBe("Nimali made a change");
  });
});

describe("activityHref", () => {
  it("links to the right page, and not to removed files", () => {
    expect(activityHref("w1", row("vendor.created", { type: "vendor" }))).toBe("/w/w1/vendors/abc");
    expect(activityHref("w1", row("payment.paid"))).toBe("/w/w1/payments");
    expect(activityHref("w1", row("attachment.added", { type: "attachment" }))).toBe("/w/w1/receipts?file=abc");
    expect(activityHref("w1", row("attachment.removed", { type: "attachment" }))).toBeNull();
  });
});

describe("whenAgo", () => {
  const now = new Date("2026-12-23T10:00:00Z");
  const ago = (ms: number) => whenAgo(new Date(now.getTime() - ms), now, () => "date");
  it("is friendly for recent things", () => {
    expect(ago(20_000)).toBe("Just now");
    expect(ago(5 * 60_000)).toBe("5 min ago");
    expect(ago(60 * 60_000)).toBe("1 hour ago");
    expect(ago(3 * 3600_000)).toBe("3 hours ago");
    expect(ago(30 * 3600_000)).toBe("Yesterday");
    expect(ago(4 * 86400_000)).toBe("4 days ago");
    expect(ago(10 * 86400_000)).toBe("date");
  });
});
