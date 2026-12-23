import { Section, Text } from "react-email";
import { Button, EmailShell, h1, p, small } from "./components/EmailShell";

export type ResetPasswordProps = { appUrl: string; firstName?: string; url: string };

/** "Choose a new password" (link works for 1 hour). Transactional: no unsubscribe link. */
export default function ResetPassword({ appUrl, firstName, url }: ResetPasswordProps) {
  return (
    <EmailShell appUrl={appUrl} preview="Choose a new MangalaMate password">
      <Text style={h1}>Choose a new password</Text>
      <Text style={p}>{firstName ? `Hi ${firstName}! ` : "Hi! "}Tap the button to choose a new password. The link works for 1 hour.</Text>
      <Section style={{ padding: "6px 0 14px" }}>
        <Button href={url}>Choose a new password</Button>
      </Section>
      <Text style={small}>If you didn&apos;t ask for this, you can ignore this email. Your password stays the same.</Text>
    </EmailShell>
  );
}

ResetPassword.PreviewProps = { appUrl: "http://localhost:3000", firstName: "Nimali", url: "#" } satisfies ResetPasswordProps;
