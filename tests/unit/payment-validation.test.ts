import { describe, expect, it } from "vitest";
import { addDays, localDate, toInputDate } from "@/lib/dates";
import { addPaymentSchema, pressKey } from "@/lib/validation/payment";

const today = toInputDate(localDate());
const base = { categoryId: "6b2b57018c9d0f5f3170c8f4", amountCents: 15_000_000, status: "paid" as const, date: today, payerKey: "bride" };

describe("addPaymentSchema", () => {
  it("accepts a paid expense today", () => {
    expect(addPaymentSchema.safeParse(base).success).toBe(true);
  });
  it("needs an amount and a category", () => {
    expect(addPaymentSchema.safeParse({ ...base, amountCents: 0 }).success).toBe(false);
    expect(addPaymentSchema.safeParse({ ...base, categoryId: "" }).success).toBe(false);
  });
  it("won't take a paid date in the future, but a due date can be", () => {
    const tomorrow = toInputDate(addDays(localDate(), 1));
    expect(addPaymentSchema.safeParse({ ...base, date: tomorrow }).success).toBe(false);
    expect(addPaymentSchema.safeParse({ ...base, status: "due", date: tomorrow }).success).toBe(true);
  });
  it("rejects impossible dates", () => {
    expect(addPaymentSchema.safeParse({ ...base, status: "due", date: "2027-02-31" }).success).toBe(false);
  });
});

describe("pressKey", () => {
  it("types digits and 000", () => {
    expect(["1", "5", "000"].reduce(pressKey, "")).toBe("15000");
  });
  it("ignores leading zeros and backspaces", () => {
    expect(pressKey("", "0")).toBe("");
    expect(pressKey("", "000")).toBe("");
    expect(pressKey("150", "back")).toBe("15");
  });
  it("stops at 10 digits", () => {
    expect(pressKey("9999999999", "1")).toBe("9999999999");
    expect(pressKey("99999999", "000")).toBe("99999999");
  });
});
