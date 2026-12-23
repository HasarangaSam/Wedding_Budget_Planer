import type { Metadata } from "next";
import { ComingSoon } from "@/components/app/ComingSoon";
import { requireMember } from "@/lib/permissions";

export const metadata: Metadata = { title: "Receipts & proof" };

export default async function Page(props: PageProps<"/w/[weddingId]/receipts">) {
  const { weddingId } = await props.params;
  await requireMember(weddingId);
  return (
    <ComingSoon title="Receipts & proof" phase="Phase 2" image="/images/mate-receipts.webp">
      Receipt photos and bank transfer screenshots, linked to each payment.
    </ComingSoon>
  );
}
