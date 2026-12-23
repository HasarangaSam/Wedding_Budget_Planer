"use client";

import Image from "next/image";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto flex w-full max-w-[640px] flex-1 flex-col items-center justify-center gap-4 px-5 py-16 text-center">
      <Image src="/images/mate-oops.webp" alt="" width={220} height={220} className="mate" />
      <h1 className="text-[36px]">Something went wrong</h1>
      <p className="text-muted-ink">Your data is safe. Please try again.</p>
      <button type="button" onClick={reset} className="min-h-12 rounded-full bg-kandyan-red px-6 font-bold text-white">
        Try again
      </button>
    </main>
  );
}
