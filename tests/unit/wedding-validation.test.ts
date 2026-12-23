import { describe, expect, it } from "vitest";
import { budgetStep, dateStep, eventsStep, namesStep, onboardingSchema, styleStep } from "@/lib/validation/wedding";

const good = {
  yourName: "Nimali",
  partnerName: "Kasun",
  side: "bride",
  weddingDate: "2027-05-14",
  poruwaTime: "10:42",
  style: "sinhala-buddhist",
  payers: ["bride", "groom", "couple"],
  events: [{ kind: "homecoming", date: "2027-05-16" }],
  totalBudget: "50L",
  guests: "320",
};

describe("onboarding steps", () => {
  it("accepts a complete set of answers", () => {
    const r = onboardingSchema.parse(good);
    expect(r.guests).toBe(320);
    expect(r.yourName).toBe("Nimali");
  });
  it("needs both names", () => {
    expect(namesStep.safeParse({ yourName: "Nimali", partnerName: " " }).success).toBe(false);
  });
  it("checks the date and the optional time", () => {
    expect(dateStep.safeParse({ weddingDate: "2027-02-30" }).success).toBe(false);
    expect(dateStep.safeParse({ weddingDate: "2027-05-14", poruwaTime: "" }).success).toBe(true);
    expect(dateStep.safeParse({ weddingDate: "2027-05-14", poruwaTime: "25:00" }).success).toBe(false);
  });
  it("needs a style and at least one payer", () => {
    expect(styleStep.safeParse({ style: "sinhala-buddhist", payers: [] }).success).toBe(false);
    expect(styleStep.safeParse({ style: "elvish", payers: ["bride"] }).success).toBe(false);
  });
  it("needs a date for each extra event", () => {
    expect(eventsStep.safeParse({ events: [{ kind: "engagement", date: "" }] }).success).toBe(false);
    expect(eventsStep.safeParse({ events: [] }).success).toBe(true);
  });
  it("understands lakh budgets and sane guest counts", () => {
    expect(budgetStep.safeParse({ totalBudget: "50L", guests: 320 }).success).toBe(true);
    expect(budgetStep.safeParse({ totalBudget: "lots", guests: 320 }).success).toBe(false);
    expect(budgetStep.safeParse({ totalBudget: "50L", guests: 9000 }).success).toBe(false);
  });
});
