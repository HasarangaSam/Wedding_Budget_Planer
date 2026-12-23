import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AddExpenseForm } from "@/components/app/AddExpenseForm";
import { Modal } from "@/components/app/Modal";
import { getAddExpenseData } from "@/lib/data/budget";
import { requireMember } from "@/lib/permissions";

export const metadata: Metadata = { title: "Add expense" };

/** "+ Add" opened from inside the app: the form pops up over the page you were on. */
export default async function AddModal(props: PageProps<"/w/[weddingId]/add">) {
  const { weddingId } = await props.params;
  const { category, vendor, event } = await props.searchParams;
  const { member } = await requireMember(weddingId, "editor");
  const data = await getAddExpenseData(weddingId, member.side, category, vendor, event);
  if (!data) notFound();
  return (
    <Modal label="Add an expense">
      <AddExpenseForm {...data} inModal />
    </Modal>
  );
}
