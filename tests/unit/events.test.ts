import { describe, expect, it } from "vitest";
import { eventTotals, to12h } from "@/lib/events";

describe("eventTotals", () => {
  it("adds paid and planned separately, per event", () => {
    const t = eventTotals([
      { eventId: "a", status: "paid", amountCents: 100_00 },
      { eventId: "a", status: "planned", amountCents: 250_00 },
      { eventId: "b", status: "paid", amountCents: 5_00 },
      { status: "paid", amountCents: 999_00 },
    ]);
    expect(t.get("a")).toEqual({ paidCents: 100_00, plannedCents: 250_00, count: 2 });
    expect(t.get("b")?.count).toBe(1);
    expect(t.size).toBe(2);
  });
});

describe("to12h", () => {
  it("formats Poruwa times the way people say them", () => {
    expect(to12h("09:41")).toBe("9:41 am");
    expect(to12h("12:05")).toBe("12:05 pm");
    expect(to12h("00:30")).toBe("12:30 am");
    expect(to12h("18:00")).toBe("6:00 pm");
    expect(to12h("")).toBeNull();
  });
});
