import type { Metadata } from "next";
import { ComingSoon } from "@/components/app/ComingSoon";
import { requireMember } from "@/lib/permissions";

export const metadata: Metadata = { title: "Venue calculator" };

export default async function Page(props: PageProps<"/w/[weddingId]/venue">) {
  const { weddingId } = await props.params;
  await requireMember(weddingId);
  return (
    <ComingSoon title="Venue calculator" phase="Phase 3" image="/images/mate-till.webp">
      Per-plate prices, hotel &quot;++&quot; and how many guests fit your budget.
    </ComingSoon>
  );
}
