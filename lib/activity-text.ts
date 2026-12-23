/** Words and links for the activity feed. Pure, so it's easy to test. */
import { formatLKR } from "@/lib/money";

export type ActivityRow = {
  verb: string;
  actor: string;
  subject: { type: string; id: string; label: string };
  amountCents?: number;
};

export function activityText(a: ActivityRow): string {
  const amt = a.amountCents ? formatLKR(a.amountCents) : "";
  const what = a.subject.label;
  switch (a.verb) {
    case "payment.created":
      return amt ? `${a.actor} added ${amt} for ${what}` : `${a.actor} added ${what}`;
    case "payment.paid":
      return amt ? `${a.actor} marked ${amt} paid · ${what}` : `${a.actor} marked ${what} paid`;
    case "payment.snoozed":
      return `${a.actor} snoozed the reminder for ${what}`;
    case "vendor.created":
      return `${a.actor} added a vendor: ${what}`;
    case "attachment.added":
      return `${a.actor} saved proof: ${what}`;
    case "attachment.removed":
      return `${a.actor} removed a file: ${what}`;
    default:
      return `${a.actor} made a change`;
  }
}

export function activityHref(weddingId: string, a: ActivityRow): string | null {
  const base = `/w/${weddingId}`;
  switch (a.subject.type) {
    case "vendor":
      return `${base}/vendors/${a.subject.id}`;
    case "payment":
      return `${base}/payments`;
    case "attachment":
      return a.verb === "attachment.removed" ? null : `${base}/receipts?file=${a.subject.id}`;
    default:
      return null;
  }
}

/** "Just now", "5 min ago", "3 hours ago", "Yesterday", "4 days ago", then the date. */
export function whenAgo(at: Date, now: Date = new Date(), formatDate: (d: Date) => string = (d) => d.toDateString()): string {
  const mins = Math.floor((now.getTime() - at.getTime()) / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return formatDate(at);
}
