import { Section, Text } from "react-email";
import { Button, EmailShell, h1, p, small } from "./components/EmailShell";

export type InviteProps = { appUrl: string; inviter: string; names: string; role: "editor" | "viewer"; acceptUrl: string; days: number };

/** "Kasun invited you to plan your wedding budget". Transactional: no unsubscribe link. */
export default function Invite({ appUrl, inviter, names, role, acceptUrl, days }: InviteProps) {
  return (
    <EmailShell appUrl={appUrl} preview={`${inviter} invited you to ${names}'s wedding budget`} footer={{ note: "You got this because someone typed your email address in MangalaMate. If it wasn't meant for you, ignore it." }}>
      <Text style={h1}>You&apos;re invited!</Text>
      <Text style={p}>
        <b>{inviter}</b> invited you to {names}&apos;s wedding budget on MangalaMate.{" "}
        {role === "editor" ? "You'll be able to add expenses, mark payments paid and upload receipts." : "You'll be able to see the budget, payments and receipts."}
      </Text>
      <Section style={{ padding: "6px 0 14px" }}>
        <Button href={acceptUrl}>Join the wedding</Button>
      </Section>
      <Text style={small}>The link works for {days} days. Sign in or create an account with this email address to join.</Text>
    </EmailShell>
  );
}

Invite.PreviewProps = { appUrl: "http://localhost:3000", inviter: "Nimali", names: "Nimali & Kasun", role: "editor", acceptUrl: "#", days: 7 } satisfies InviteProps;
