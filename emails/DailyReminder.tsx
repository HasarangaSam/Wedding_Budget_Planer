import { Section, Text } from "react-email";
import { Button, EmailShell, c, h1, p, sans, serif, small, type Footer } from "./components/EmailShell";

export type DailyPayment = { title: string; label: string; amount: string; when: string; late: boolean; paidUrl?: string; snoozeUrl?: string };
export type DailyReminderProps = {
  appUrl: string;
  firstName: string;
  names: string;
  preview: string;
  payments: DailyPayment[];
  overs: { name: string; over: string }[];
  milestone?: { days: number; paidPct: number };
  proofs?: { count: number; first: string; url: string };
  week?: { dueCount: number; due: string; lateCount: number; paidThisWeek: string; missingProof: number; daysToGo: number };
  openUrl: string;
  budgetUrl: string;
  footer: Footer;
};

const card = (bg: string, border: string) => ({ background: bg, border: `1px solid ${border}`, borderRadius: "16px", padding: "14px 16px", margin: "0 0 10px" }) as const;

/** The one email a person gets on a day: payments due, over-plan alerts, milestones, receipts, and on Sundays the week ahead. */
export default function DailyReminder(props: DailyReminderProps) {
  const { payments, overs, milestone, proofs, week } = props;
  const anyLate = payments.some((x) => x.late);
  const heading = payments.length
    ? anyLate
      ? "A payment needs you"
      : payments.length === 1
        ? "A payment is coming up"
        : `${payments.length} payments coming up`
    : week
      ? "Your week ahead"
      : overs.length
        ? overs.length === 1
          ? `${overs[0].name} is over plan`
          : `${overs.length} categories are over plan`
        : milestone
          ? `${milestone.days} days to go!`
          : "Receipts to add";

  return (
    <EmailShell appUrl={props.appUrl} preview={props.preview} footer={props.footer}>
      <Text style={h1}>{heading}</Text>
      <Text style={p}>
        Hi {props.firstName}! Here&apos;s what&apos;s happening with {props.names}&apos;s wedding budget.
      </Text>

      {payments.map((x, i) => (
        <Section key={i} style={card(x.late ? c.amberSoft : c.ivory, x.late ? "#D98A2B" : c.line)}>
          <Text style={{ fontFamily: sans, fontSize: "16px", fontWeight: 700, color: c.ink, margin: "0 0 2px" }}>
            {x.title} · {x.label}
          </Text>
          <Text style={{ fontFamily: serif, fontSize: "24px", fontWeight: 700, color: c.ink, margin: "0 0 2px" }}>{x.amount}</Text>
          <Text style={{ ...small, color: x.late ? c.amberInk : c.muted, fontWeight: x.late ? 700 : 400, margin: "0 0 10px" }}>{x.when}</Text>
          {x.paidUrl && <Button href={x.paidUrl}>Mark as paid</Button>}
          {x.snoozeUrl && (
            <>
              {"  "}
              <Button href={x.snoozeUrl} tone="outline">
                Snooze 3 days
              </Button>
            </>
          )}
        </Section>
      ))}

      {overs.map((o, i) => (
        <Section key={`o${i}`} style={card(c.amberSoft, "#D98A2B")}>
          <Text style={{ ...p, margin: 0, color: c.amberInk }}>
            <b>{o.name}</b> is booked <b>{o.over}</b> over its plan. Move money from your safety cushion or another category to stay on track.
          </Text>
        </Section>
      ))}

      {milestone && (
        <Section style={card(c.goldSoft, c.line)}>
          <Text style={{ ...p, margin: 0, color: c.goldInk }}>
            <b>{milestone.days} days to go!</b> You&apos;ve paid <b>{milestone.paidPct}%</b> of your budget so far.
          </Text>
        </Section>
      )}

      {week && (
        <Section style={card(c.ivory, c.line)}>
          <Text style={{ fontFamily: serif, fontSize: "20px", fontWeight: 700, color: c.red, margin: "0 0 8px" }}>This week</Text>
          <Text style={{ ...p, margin: "0 0 4px" }}>
            {week.dueCount ? (
              <>
                <b>{week.dueCount === 1 ? "1 payment" : `${week.dueCount} payments`}</b> due in the next 7 days: <b>{week.due}</b>
              </>
            ) : (
              "Nothing due in the next 7 days."
            )}
          </Text>
          {week.lateCount > 0 && <Text style={{ ...p, margin: "0 0 4px", color: c.amberInk }}>{week.lateCount === 1 ? "1 payment is" : `${week.lateCount} payments are`} late.</Text>}
          <Text style={{ ...p, margin: "0 0 4px" }}>Paid in the last 7 days: {week.paidThisWeek}</Text>
          {week.missingProof > 0 && <Text style={{ ...p, margin: "0 0 4px" }}>{week.missingProof === 1 ? "1 payment has" : `${week.missingProof} payments have`} no receipt yet.</Text>}
          <Text style={{ ...small, marginTop: "6px" }}>{week.daysToGo > 0 ? `${week.daysToGo} days to the wedding.` : "Congratulations!"}</Text>
        </Section>
      )}

      {proofs && proofs.count > 0 && (
        <Section style={card(c.ivory, c.line)}>
          <Text style={{ ...p, margin: "0 0 10px" }}>
            {proofs.count === 1 ? (
              <>
                Snap the receipt or bank screenshot for <b>{proofs.first}</b> so it&apos;s easy to find later.
              </>
            ) : (
              <>
                <b>{proofs.count} payments</b> still need a receipt or bank screenshot.
              </>
            )}
          </Text>
          <Button href={proofs.url} tone="outline">
            Add proof
          </Button>
        </Section>
      )}

      <Section style={{ paddingTop: "10px" }}>
        <Button href={props.openUrl}>Open MangalaMate</Button>
      </Section>
    </EmailShell>
  );
}

DailyReminder.PreviewProps = {
  appUrl: "http://localhost:3000",
  firstName: "Nimali",
  names: "Nimali & Kasun",
  preview: "2 payments need you now · Rs. 210,000",
  payments: [
    { title: "Rose Décor", label: "2nd payment", amount: "Rs. 60,000", when: "Was due 22 Dec 2026 · 1 day late", late: true, paidUrl: "#", snoozeUrl: "#" },
    { title: "Shiran Photography", label: "Balance", amount: "Rs. 150,000", when: "Due 30 Dec 2026 · in 7 days", late: false, paidUrl: "#", snoozeUrl: "#" },
  ],
  overs: [{ name: "Décor & Poruwa", over: "Rs. 80,000" }],
  milestone: { days: 100, paidPct: 58 },
  proofs: { count: 2, first: "Sweet Kavili", url: "#" },
  week: { dueCount: 2, due: "Rs. 210,000", lateCount: 1, paidThisWeek: "Rs. 45,000", missingProof: 3, daysToGo: 142 },
  openUrl: "#",
  budgetUrl: "#",
  footer: { settingsUrl: "#", unsubPaymentsUrl: "#", unsubAllUrl: "#" },
} satisfies DailyReminderProps;
