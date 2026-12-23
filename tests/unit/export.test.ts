import { describe, expect, it } from "vitest";
import { csvCell, exportFileName, paymentRows, rupees, toCsv } from "@/lib/export";
import { isDeleteConfirmed, payersSchema, weddingDetailsSchema } from "@/lib/validation/settings";

const d = (s: string) => new Date(`${s}T00:00:00Z`);

describe("csv export", () => {
  it("quotes commas, quotes and new lines", () => {
    expect(csvCell("Rose Décor")).toBe("Rose Décor");
    expect(csvCell("Hall, Kandy")).toBe('"Hall, Kandy"');
    expect(csvCell('The "big" day')).toBe('"The ""big"" day"');
    expect(csvCell("line1\nline2")).toBe('"line1\nline2"');
    expect(csvCell(null)).toBe("");
  });

  it("stops spreadsheet formulas in text", () => {
    expect(csvCell("=HYPERLINK(\"x\")")).toBe("\"'=HYPERLINK(\"\"x\"\")\"");
    expect(csvCell("+94 77 123")).toBe("'+94 77 123");
    expect(csvCell("@home")).toBe("'@home");
    expect(csvCell("-5")).toBe("'-5");
  });

  it("writes rupees as plain numbers", () => {
    expect(rupees(15_000_000)).toBe("150000.00");
    expect(rupees(1)).toBe("0.01");
  });

  it("builds rows in date order with names, not ids", () => {
    const rows = paymentRows(
      [
        { status: "planned", dueDate: d("2027-01-10"), label: "Balance", amountCents: 15_000_000, payerKey: "shared", categoryId: "c1", vendorId: "v1", attachmentCount: 0 },
        { status: "paid", paidAt: d("2026-11-02"), label: "Advance", amountCents: 5_000_000, payerKey: "bride", categoryId: "c1", vendorId: "v1", eventId: "e1", method: "bank-transfer", attachmentCount: 2, note: "Paid at the studio" },
      ],
      {
        categories: new Map([["c1", "Photography & video"]]),
        vendors: new Map([["v1", "Shiran Photography"]]),
        events: new Map([["e1", "Pre-shoot"]]),
        payers: new Map([["bride", "Bride's family"]]),
      },
    );
    expect(rows[0]).toEqual(["Paid", "", "2026-11-02", "Photography & video", "Shiran Photography", "Advance", "50000.00", "Bride's family", "Pre-shoot", "bank-transfer", "", "2", "Paid at the studio"]);
    expect(rows[1][0]).toBe("To pay");
    expect(rows[1][7]).toBe("Shared");
  });

  it("starts with a BOM and uses CRLF", () => {
    expect(toCsv([["a", "b"], ["c", "d,e"]])).toBe('\uFEFFa,b\r\nc,"d,e"\r\n');
  });

  it("names the file after the couple", () => {
    expect(exportFileName("Nimali", "Kasun Perera", d("2026-12-23"))).toBe("nimali-kasun-perera-budget-2026-12-23.csv");
    expect(exportFileName("නිමාලි", "", d("2026-12-23"))).toBe("wedding-wedding-budget-2026-12-23.csv");
  });
});

describe("settings validation", () => {
  it("sorts and de-duplicates reminder days", () => {
    const r = weddingDetailsSchema.parse({ partnerA: " Nimali ", partnerB: "Kasun", guests: "320", reminderDays: [1, 7, 7, "14"] });
    expect(r).toEqual({ partnerA: "Nimali", partnerB: "Kasun", guests: 320, reminderDays: [14, 7, 1] });
    expect(weddingDetailsSchema.safeParse({ partnerA: "a", partnerB: "b", guests: 0, reminderDays: [] }).success).toBe(false);
    expect(weddingDetailsSchema.safeParse({ partnerA: "a", partnerB: "b", guests: 0, reminderDays: [5] }).success).toBe(false);
  });

  it("needs 1–6 payers with different names", () => {
    expect(payersSchema.safeParse([{ key: "bride", label: "Bride's family" }, { label: "Uncle Sunil" }]).success).toBe(true);
    expect(payersSchema.safeParse([]).success).toBe(false);
    expect(payersSchema.safeParse([{ label: "Amma" }, { label: "amma" }]).success).toBe(false);
    expect(payersSchema.safeParse(Array.from({ length: 7 }, (_, i) => ({ label: `P${i}` }))).success).toBe(false);
  });

  it("asks the owner to type delete", () => {
    expect(isDeleteConfirmed(" Delete ")).toBe(true);
    expect(isDeleteConfirmed("yes")).toBe(false);
  });
});
