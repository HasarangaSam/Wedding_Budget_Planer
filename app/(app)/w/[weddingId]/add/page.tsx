import type { Metadata } from "next";
import { ComingSoon } from "@/components/app/ComingSoon";
import { requireMember } from "@/lib/permissions";

export const metadata: Metadata = { title: "Add expense" };

export default async function Page(props: PageProps<"/w/[weddingId]/add">) {
  const { weddingId } = await props.params;
  await requireMember(weddingId, "editor");
  return (
    <ComingSoon title="Add expense" phase="Phase 1" image="/images/mate-start.webp">
      The quick keypad with lakh input, categories, who&apos;s paying and receipt photos.
    </ComingSoon>
  );
}
