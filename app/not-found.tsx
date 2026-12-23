import Image from "next/image";
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-[640px] flex-1 flex-col items-center justify-center gap-4 px-5 py-16 text-center">
      <Image src="/images/mate-oops.webp" alt="" width={220} height={220} className="mate" />
      <h1 className="text-[36px]">We couldn&apos;t find that page</h1>
      <p className="text-muted-ink">It may have moved, or you may not have access to it.</p>
      <Link href="/home" className="inline-flex min-h-12 items-center rounded-full bg-kandyan-red px-6 font-bold text-white">
        Back to my plan
      </Link>
    </main>
  );
}
