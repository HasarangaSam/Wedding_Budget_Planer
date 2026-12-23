import { notFound } from "next/navigation";
import { AppHeader } from "@/components/app/AppHeader";
import { requireMember } from "@/lib/permissions";
import { getWedding } from "@/lib/data/wedding";
import { canEdit } from "@/lib/roles";

export default async function WeddingLayout(props: LayoutProps<"/w/[weddingId]">) {
  const { weddingId } = await props.params;
  const { member } = await requireMember(weddingId);
  const wedding = await getWedding(weddingId);
  if (!wedding) notFound();
  const { partnerA, partnerB } = wedding.coupleNames;

  return (
    <>
      <AppHeader
        weddingId={weddingId}
        initials={[partnerA.charAt(0).toUpperCase(), partnerB.charAt(0).toUpperCase()]}
        coupleLabel={`${partnerA} and ${partnerB}`}
        canEdit={canEdit(member.role)}
      />
      <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-5 px-5 pt-6 pb-12">{props.children}</main>
      {props.modal}
    </>
  );
}
