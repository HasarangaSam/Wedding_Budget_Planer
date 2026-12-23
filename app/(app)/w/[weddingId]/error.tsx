"use client";

import Image from "next/image";

/** Inside a wedding: keep the header, show Mate and a retry. */
export default function WeddingError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className="flex flex-col items-center gap-4 rounded-card border border-gold-line bg-white px-5 py-12 text-center shadow-gold">
      <Image src="/images/mate-oops.webp" alt="" width={180} height={180} className="mate" />
      <h1 className="text-[32px]">Something went wrong</h1>
      <p className="text-muted-ink">Your data is safe. Please try again.</p>
      <button type="button" onClick={reset} className="min-h-12 rounded-full bg-kandyan-red px-6 font-bold text-white">
        Try again
      </button>
    </section>
  );
}
