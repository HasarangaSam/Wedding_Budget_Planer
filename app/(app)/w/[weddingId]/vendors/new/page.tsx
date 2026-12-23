import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAddExpenseData, getBudgetData } from "@/lib/data/budget";
import { toInputDate } from "@/lib/dates";
import { requireMember } from "@/lib/permissions";
import { VendorForm } from "./VendorForm";

export const metadata: Metadata = { title: "Add vendor" };

export default async function NewVendorPage(props: PageProps<"/w/[weddingId]/vendors/new">) {
  const { weddingId } = await props.params;
  const { category } = await props.searchParams;
  const { member } = await requireMember(weddingId, "editor");
  const [form, data] = await Promise.all([getAddExpenseData(weddingId, member.side, category), getBudgetData(weddingId)]);
  if (!form || !data) notFound();
  return (
    <>
      <Link href={`/w/${weddingId}/vendors`} className="inline-flex min-h-11 items-center gap-1.5 self-start font-bold text-kandyan-red">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m15 18-6-6 6-6" />
        </svg>
        Vendors
      </Link>
      <h1 className="text-[34px] leading-tight">Add a vendor</h1>
      <VendorForm
        weddingId={weddingId}
        weddingDate={toInputDate(data.wedding.weddingDate)}
        categories={form.categories.filter((c) => c.key !== "buffer")}
        payers={form.payers}
        defaultPayer={form.defaultPayer}
        initialCategoryId={form.initialCategoryId}
      />
    </>
  );
}
