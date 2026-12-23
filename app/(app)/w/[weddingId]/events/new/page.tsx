import type { Metadata } from "next";
import Link from "next/link";
import { addDays, localDate, toInputDate } from "@/lib/dates";
import { requireMember } from "@/lib/permissions";
import { EventForm } from "../EventForm";

export const metadata: Metadata = { title: "Add an event" };

export default async function NewEventPage(props: PageProps<"/w/[weddingId]/events/new">) {
  const { weddingId } = await props.params;
  await requireMember(weddingId, "editor");
  return (
    <>
      <Link href={`/w/${weddingId}/events`} className="inline-flex min-h-11 items-center gap-1.5 self-start font-bold text-kandyan-red">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m15 18-6-6 6-6" />
        </svg>
        All events
      </Link>
      <section aria-labelledby="new-event" className="flex w-full max-w-[640px] flex-col gap-4 rounded-card border border-gold-line bg-white p-5 shadow-gold sm:p-6">
        <h1 id="new-event" className="text-[30px] leading-tight">
          Add an event
        </h1>
        <EventForm weddingId={weddingId} defaultDate={toInputDate(addDays(localDate(), 60))} />
      </section>
    </>
  );
}
