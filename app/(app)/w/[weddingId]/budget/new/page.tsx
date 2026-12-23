import type { Metadata } from "next";
import Link from "next/link";
import { getBudgetData } from "@/lib/data/budget";
import { requireMember } from "@/lib/permissions";
import { NewCategoryForm } from "./NewCategoryForm";

export const metadata: Metadata = { title: "Add a category" };

export default async function NewCategoryPage(props: PageProps<"/w/[weddingId]/budget/new">) {
  const { weddingId } = await props.params;
  await requireMember(weddingId, "editor");
  const data = await getBudgetData(weddingId);
  const cushion = data?.categories.find((c) => c.key === "buffer");
  return (
    <>
      <Link href={`/w/${weddingId}/budget`} className="inline-flex min-h-11 items-center gap-1.5 self-start font-bold text-kandyan-red">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m15 18-6-6 6-6" />
        </svg>
        Budget
      </Link>
      <h1 className="text-[34px] leading-tight">Add a category</h1>
      <p className="-mt-2 text-muted-ink">For anything the usual list doesn&apos;t cover, like dancers, a photo booth or a hair stylist.</p>
      <NewCategoryForm weddingId={weddingId} cushionCents={cushion?.plannedCents ?? null} />
    </>
  );
}
