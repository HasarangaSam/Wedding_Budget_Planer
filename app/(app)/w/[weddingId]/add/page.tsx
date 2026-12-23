import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AddExpenseForm } from "@/components/app/AddExpenseForm";
import { getAddExpenseData } from "@/lib/data/budget";
import { requireMember } from "@/lib/permissions";

export const metadata: Metadata = { title: "Add expense" };

/** Full page version (opened from a link, a refresh or an email). */
export default async function AddPage(props: PageProps<"/w/[weddingId]/add">) {
  const { weddingId } = await props.params;
  const { category, vendor, event } = await props.searchParams;
  const { member } = await requireMember(weddingId, "editor");
  const data = await getAddExpenseData(weddingId, member.side, category, vendor, event);
  if (!data) notFound();
  return (
    <div className="flex justify-center">
      <AddExpenseForm {...data} />
    </div>
  );
}
