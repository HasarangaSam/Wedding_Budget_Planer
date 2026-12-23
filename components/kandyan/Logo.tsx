import Image from "next/image";
import Link from "next/link";
import logo from "@/public/images/logo.webp";

/**
 * The MangalaMate logo: Sinhala "මංගල" in Kandyan red + "Mate" in gold with a lotus.
 * Source: design/brand/logo-horizontal-original.webp. A gold sheen (masked to the letters)
 * sweeps across once on load and again on hover.
 */
/** `lazy` for copies below the fold (the footer); the header logo is often the biggest thing painted on a phone. */
export function Logo({ href = "/", size = "md", lazy = false }: { href?: string; size?: "md" | "lg"; lazy?: boolean }) {
  const height = size === "lg" ? "h-12 sm:h-14" : "h-8 sm:h-10";
  return (
    <Link href={href} className="group relative flex min-w-0 flex-none items-center no-underline">
      <Image
        src={logo}
        alt="MangalaMate"
        loading={lazy ? "lazy" : "eager"}
        fetchPriority={lazy ? "auto" : "high"}
        sizes={size === "lg" ? "290px" : "205px"}
        className={`w-auto ${height} ${size === "lg" ? "animate-[rise_600ms_var(--ease-out-soft)_both]" : ""}`}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 mix-blend-overlay [animation:sheen_1.4s_var(--ease-out-soft)_0.5s_both] [background:linear-gradient(105deg,transparent_38%,rgb(255_244_214/0.95)_50%,transparent_62%)_130%_0/260%_100%_no-repeat] [mask:url(/images/logo.webp)_center/100%_100%_no-repeat] group-hover:[animation:sheen-again_1.1s_var(--ease-out-soft)_both]"
      />
    </Link>
  );
}
