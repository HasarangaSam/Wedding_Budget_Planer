import { describe, expect, it } from "vitest";
import { daysUntil, formatDate, localDate } from "@/lib/dates";

const utcDay = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d));

describe("dates (Asia/Colombo, UTC+5:30)", () => {
  it("02:00 UTC is already 07:30 the same day in Colombo", () => {
    expect(localDate(new Date("2026-12-23T02:00:00Z"))).toEqual(utcDay(2026, 12, 23));
  });

  it("19:00 UTC is already the next day in Colombo", () => {
    expect(localDate(new Date("2026-12-23T19:00:00Z"))).toEqual(utcDay(2026, 12, 24));
  });

  it("142 days from 23 Dec 2026 to 14 May 2027 (the design's demo)", () => {
    expect(daysUntil(utcDay(2027, 5, 14), new Date("2026-12-23T04:00:00Z"))).toBe(142);
  });

  it("is 0 on the day and negative after", () => {
    const now = new Date("2027-05-14T03:00:00Z");
    expect(daysUntil(utcDay(2027, 5, 14), now)).toBe(0);
    expect(daysUntil(utcDay(2027, 5, 12), now)).toBe(-2);
  });

  it("formats dates the Sri Lankan way", () => {
    expect(formatDate(utcDay(2027, 5, 14))).toBe("14 May 2027");
  });
});
