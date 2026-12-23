import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["600", "700"],
  style: ["normal", "italic"],
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
  title: {
    default: "MangalaMate: your wedding budget's best mate",
    template: "%s · MangalaMate",
  },
  description:
    "A friendly wedding budget planner for Sri Lankan couples. Per-plate venue costs, both families' share, vendor advances, receipts and email reminders, all in one happy place.",
  openGraph: {
    title: "MangalaMate",
    description: "Your wedding budget's best mate.",
    images: ["/og-image.jpg"],
    locale: "en_LK",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#8C1C13",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${cormorant.variable} ${jakarta.variable} h-full`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
