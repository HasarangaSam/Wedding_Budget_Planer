/**
 * A template (unlike the layout) remounts on every page change, so the new page's blocks
 * rise in one after another (CSS `page-in`). Search-param changes (calendar month, filters)
 * don't remount it, so they don't replay.
 *
 * No React <ViewTransition> here on purpose: in WebKit (Safari, iPhones) it left link
 * navigations stuck in our Playwright phone test. CSS alone works everywhere.
 */
export default function WeddingTemplate({ children }: { children: React.ReactNode }) {
  return <div className="page-in flex flex-col gap-5">{children}</div>;
}
