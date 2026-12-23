import type { Metadata } from "next";
import { ComingSoon } from "@/components/app/ComingSoon";
import { LotusDivider } from "@/components/kandyan/LotusDivider";
import { getWedding } from "@/lib/data/wedding";
import { daysUntil, formatDate } from "@/lib/dates";
import { requireMember } from "@/lib/permissions";

export const metadata: Metadata = { title: "Home" };

export default async function HomePage(props: PageProps<"/w/[weddingId]">) {
  const { weddingId } = await props.params;
  await requireMember(weddingId);
  const wedding = (await getWedding(weddingId))!;
  const days = daysUntil(wedding.weddingDate);
  const { partnerA, partnerB } = wedding.coupleNames;

  return (
    <>
      <section className="flex flex-col items-start gap-2">
        <span className="text-sm font-bold text-muted-ink">{formatDate(wedding.weddingDate)}</span>
        <h1 className="text-[40px] leading-tight">
          Hi {partnerA} &amp; {partnerB}!
        </h1>
        <p className="text-lg text-muted-ink">
          {days > 0 ? (
            <>
              <b className="font-display text-[28px] text-ink num">{days}</b> days to go until your wedding day.
            </>
          ) : days === 0 ? (
            "It's your wedding day! Congratulations! 🎉"
          ) : (
            "Congratulations, newlyweds!"
          )}
        </p>
        <LotusDivider />
      </section>
      <ComingSoon title="Your dashboard" phase="Phase 1" image="/images/mate-till.webp">
        Budget ring, who&apos;s paying, up-next payments and category cards will live here.
      </ComingSoon>
    </>
  );
}
