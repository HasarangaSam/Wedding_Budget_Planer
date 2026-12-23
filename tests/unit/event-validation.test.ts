import { describe, expect, it } from "vitest";
import { addDays, localDate, toInputDate } from "@/lib/dates";
import { eventSchema } from "@/lib/validation/event";

const soon = toInputDate(addDays(localDate(), 60));

describe("eventSchema", () => {
  it("accepts a homecoming with optional details", () => {
    const v = eventSchema.parse({ kind: "homecoming", title: "Homecoming", date: soon, startTime: "18:30", venueName: "Queen's Hotel", city: "Kandy", guests: "180" });
    expect(v.guests).toBe(180);
    expect(v.startTime).toBe("18:30");
  });
  it("treats an empty time as no time", () => {
    expect(eventSchema.parse({ kind: "other", title: "Dinner", date: soon, startTime: "" }).startTime).toBeUndefined();
  });
  it("explains bad input", () => {
    const r = eventSchema.safeParse({ kind: "party", title: "", date: "2026-02-30", startTime: "25:00", guests: -1 });
    expect(r.success).toBe(false);
    const msg = r.error!.issues.map((i) => i.message).join(" | ");
    expect(msg).toMatch(/Give the event a name/);
    expect(msg).toMatch(/Pick a time/);
    expect(msg).toMatch(/negative/);
  });
  it("keeps dates sensible", () => {
    expect(eventSchema.safeParse({ kind: "other", title: "x", date: toInputDate(addDays(localDate(), 365 * 6)) }).success).toBe(false);
  });
});
