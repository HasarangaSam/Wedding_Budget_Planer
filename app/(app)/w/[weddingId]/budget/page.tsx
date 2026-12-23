import type { Metadata } from "next";
import { ComingSoon } from "@/components/app/ComingSoon";
import { requireMember } from "@/lib/permissions";

export const metadata: Metadata = { title: "Budget" };

export default async function Page(props: PageProps<"/w/[weddingId]/budget">) {
  const { weddingId } = await props.params;
  await requireMember(weddingId);
  return (
    <ComingSoon title="Budget" phase="Phase 1" image="/images/mate-till.webp">
      Every category as a card: planned, spent and still to pay.
    </ComingSoon>
  );
}
