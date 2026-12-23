import type { Metadata } from "next";
import { ComingSoon } from "@/components/app/ComingSoon";
import { requireMember } from "@/lib/permissions";

export const metadata: Metadata = { title: "Events" };

export default async function Page(props: PageProps<"/w/[weddingId]/events">) {
  const { weddingId } = await props.params;
  await requireMember(weddingId);
  return (
    <ComingSoon title="Events" phase="Phase 3" image="/images/mate-celebrate.webp">
      Engagement, Poruwa day, homecoming and more.
    </ComingSoon>
  );
}
