import Image from "next/image";
import Link from "next/link";
import logo from "@/public/images/logo.webp";

/** The MangalaMate logo (Sinhala "මංගල" + "Mate" with the lotus and elephant vine). Source: design/brand/logo-original.png */
export function Logo({ href = "/", size = "md" }: { href?: string; size?: "md" | "lg" }) {
  const height = size === "lg" ? "h-[96px] sm:h-[112px]" : "h-[52px] sm:h-[60px]";
  return (
    <Link href={href} className="flex min-w-0 flex-none items-center no-underline">
      <Image src={logo} alt="MangalaMate" priority sizes={size === "lg" ? "150px" : "75px"} className={`w-auto ${height}`} />
    </Link>
  );
}
