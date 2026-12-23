import Link from "next/link";

/** Lotus mark + "MangalaMate" wordmark. */
export function Logo({ href = "/", size = "md" }: { href?: string; size?: "md" | "lg" }) {
  const box = size === "lg" ? "size-10" : "size-[38px]";
  const text = size === "lg" ? "text-[26px]" : "text-[20px] sm:text-[25px]";
  return (
    <Link href={href} className="flex min-w-0 items-center gap-2.5 text-kandyan-red no-underline">
      <span className={`flex flex-none items-center justify-center rounded-xl bg-kandyan-red text-antique-gold ${box}`}>
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 20c-4 0-8-3-8-7 3 0 6 2 8 5 2-3 5-5 8-5 0 4-4 7-8 7z" />
          <path d="M12 18c-2-2-3-5-3-8 0-3 1.5-5.5 3-7 1.5 1.5 3 4 3 7 0 3-1 6-3 8z" />
        </svg>
      </span>
      <span className={`min-w-0 truncate font-display font-bold num ${text}`}>MangalaMate</span>
    </Link>
  );
}
