import type { Metadata } from "next";
import { ComingSoon } from "@/components/app/ComingSoon";
import { requireMember } from "@/lib/permissions";

export const metadata: Metadata = { title: "Payments" };

export default async function Page(props: PageProps<"/w/[weddingId]/payments">) {
  const { weddingId } = await props.params;
  await requireMember(weddingId);
  return (
    <ComingSoon title="Payments" phase="Phase 2" image="/images/mate-bell.png">
      A timeline and calendar of everything paid and still to pay.
    </ComingSoon>
  );
}
