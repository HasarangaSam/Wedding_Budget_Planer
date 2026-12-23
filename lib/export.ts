import { toInputDate } from "@/lib/dates";

/** CSV export of a wedding's payments. Pure: the route handler loads the data and passes it in. */

export type ExportPayment = {
  status: "planned" | "paid";
  dueDate?: Date | null;
  paidAt?: Date | null;
  label: string;
  amountCents: number;
  payerKey: string;
  categoryId: string;
  vendorId?: string | null;
  eventId?: string | null;
  method?: string | null;
  reference?: string | null;
  attachmentCount?: number | null;
  note?: string | null;
};

export type ExportLookups = {
  categories: Map<string, string>;
  vendors: Map<string, string>;
  events: Map<string, string>;
  payers: Map<string, string>;
};

export const CSV_HEADER = ["Status", "Due date", "Paid on", "Category", "Vendor", "What for", "Amount (Rs.)", "Paid by", "Event", "Method", "Reference", "Receipts", "Note"];

/**
 * One CSV cell. Quotes when needed, and stops spreadsheet formula injection: text starting with
 * = + - @ (or a tab / carriage return) gets a leading apostrophe so Excel shows it as text.
 */
export function csvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  let s = String(value);
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Rupees with two decimals and no separators, so spreadsheets read it as a number. */
export const rupees = (cents: number) => (cents / 100).toFixed(2);

export function paymentRows(payments: ExportPayment[], l: ExportLookups): string[][] {
  const sorted = [...payments].sort((a, b) => (a.paidAt ?? a.dueDate ?? new Date(0)).getTime() - (b.paidAt ?? b.dueDate ?? new Date(0)).getTime());
  return sorted.map((p) => [
    p.status === "paid" ? "Paid" : "To pay",
    p.dueDate ? toInputDate(p.dueDate) : "",
    p.paidAt ? toInputDate(p.paidAt) : "",
    l.categories.get(p.categoryId) ?? "",
    (p.vendorId && l.vendors.get(p.vendorId)) || "",
    p.label,
    rupees(p.amountCents),
    p.payerKey === "shared" ? "Shared" : (l.payers.get(p.payerKey) ?? p.payerKey),
    (p.eventId && l.events.get(p.eventId)) || "",
    p.method ?? "",
    p.reference ?? "",
    String(p.attachmentCount ?? 0),
    p.note ?? "",
  ]);
}

/** Rows → CSV text with a BOM, so Excel opens "Décor" and "→" correctly. */
export function toCsv(rows: (string | number)[][]): string {
  return "\uFEFF" + rows.map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

/** "nimali-kasun-budget-2026-12-23.csv" */
export function exportFileName(partnerA: string, partnerB: string, today: Date): string {
  const slug = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "wedding";
  return `${slug(partnerA)}-${slug(partnerB)}-budget-${toInputDate(today)}.csv`;
}
