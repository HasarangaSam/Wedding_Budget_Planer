import type { Metadata } from "next";
import { ComingSoon } from "@/components/app/ComingSoon";
import { requireMember } from "@/lib/permissions";

export const metadata: Metadata = { title: "Vendors" };

export default async function Page(props: PageProps<"/w/[weddingId]/vendors">) {
  const { weddingId } = await props.params;
  await requireMember(weddingId);
  return (
    <ComingSoon title="Vendors" phase="Phase 2" image="/images/mate-start.webp">
      Every vendor with their advance, instalments and balance.
    </ComingSoon>
  );
}
