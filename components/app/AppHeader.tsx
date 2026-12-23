"use client";

import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import { useEffect, useRef } from "react";
import { LiyawelaBand } from "@/components/kandyan/LiyawelaBand";
import { Logo } from "@/components/kandyan/Logo";

const TABS = [
  { segment: null, href: "", label: "Home" },
  { segment: "budget", href: "/budget", label: "Budget" },
  { segment: "vendors", href: "/vendors", label: "Vendors" },
  { segment: "payments", href: "/payments", label: "Payments" },
  { segment: "receipts", href: "/receipts", label: "Receipts" },
  { segment: "events", href: "/events", label: "Events" },
] as const;

export function AppHeader({
  weddingId,
  initials,
  coupleLabel,
  canEdit,
}: {
  weddingId: string;
  initials: [string, string];
  coupleLabel: string;
  canEdit: boolean;
}) {
  const segment = useSelectedLayoutSegment();
  const base = `/w/${weddingId}`;
  const activeRef = useRef<HTMLAnchorElement>(null);

  // On phones, keep the active tab in view.
  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [segment]);

  return (
    <header className="w-full border-b border-gold-line bg-white">
      <LiyawelaBand height={14} />
      <div className="mx-auto flex w-full max-w-[1200px] items-center justify-between gap-3 px-5 pt-3.5">
        <Logo href={base} />
        <div className="flex flex-none items-center gap-2 sm:gap-2.5">
          {canEdit && (
            <Link
              href={`${base}/add`}
              aria-label="Add expense"
              className="inline-flex min-h-11 items-center gap-1 rounded-full bg-kandyan-red pr-4 pl-3 text-[15px] font-extrabold text-white sm:gap-1.5 sm:pr-[18px] sm:pl-3.5"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" aria-hidden="true">
                <path d="M12 5v14M5 12h14" />
              </svg>
              Add
            </Link>
          )}
          {/* The initials are a picture; the link's name is the text people hear. 44 px tall to tap. */}
          <Link href={`${base}/settings`} className="flex min-h-11 min-w-11 items-center justify-center">
            <span className="sr-only">Settings for {coupleLabel}</span>
            <span aria-hidden="true" className="flex size-9 items-center justify-center rounded-full border-2 border-white bg-sandal text-sm font-extrabold text-kandyan-red">
              {initials[0]}
            </span>
            <span aria-hidden="true" className="-ml-2.5 flex size-9 items-center justify-center rounded-full border-2 border-white bg-gold-soft text-sm font-extrabold text-gold-ink">
              {initials[1]}
            </span>
          </Link>
        </div>
      </div>
      <nav aria-label="App sections" className="no-scrollbar mx-auto flex w-full max-w-[1200px] gap-2 overflow-x-auto px-5 py-3">
        {TABS.map((tab) => {
          const active = segment === tab.segment;
          return (
            <Link
              key={tab.label}
              href={`${base}${tab.href}`}
              ref={active ? activeRef : undefined}
              aria-current={active ? "page" : undefined}
              className={`inline-flex min-h-11 flex-none items-center rounded-full px-4 text-sm font-bold ${
                active ? "bg-kandyan-red text-white" : "bg-ivory text-muted-ink hover:text-kandyan-red"
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
