import { Body, Container, Head, Hr, Html, Img, Link, Preview, Section, Text } from "react-email";

/** Kandyan colours from app/globals.css. Email clients need plain hex and inline styles. */
export const c = {
  ivory: "#FBF6EC",
  sandal: "#F5E9D3",
  line: "#E8D7AE",
  red: "#8C1C13",
  ink: "#2B1A12",
  muted: "#6B5444",
  gold: "#C9962B",
  goldInk: "#6E4A0E",
  goldSoft: "#F8EBCB",
  green: "#2F6B3F",
  greenSoft: "#E4EFDF",
  amberSoft: "#FFF0DC",
  amberInk: "#7A4100",
};
export const serif = "Georgia, 'Times New Roman', serif";
export const sans = "Arial, Helvetica, sans-serif";

export const h1 = { fontFamily: serif, color: c.red, fontSize: "28px", lineHeight: "1.2", margin: "0 0 12px", fontWeight: 700 } as const;
export const p = { fontFamily: sans, color: c.ink, fontSize: "16px", lineHeight: "1.5", margin: "0 0 14px" } as const;
export const small = { fontFamily: sans, color: c.muted, fontSize: "13px", lineHeight: "1.5", margin: "0" } as const;

/** Red pill button, at least 44 px tall. */
export function Button({ href, children, tone = "red" }: { href: string; children: React.ReactNode; tone?: "red" | "outline" }) {
  const red = tone === "red";
  return (
    <Link
      href={href}
      style={{
        display: "inline-block",
        background: red ? c.red : "#FFFFFF",
        color: red ? "#FFFFFF" : c.red,
        border: `2px solid ${c.red}`,
        borderRadius: "999px",
        padding: "12px 22px",
        fontFamily: sans,
        fontSize: "15px",
        fontWeight: 700,
        textDecoration: "none",
        lineHeight: "20px",
      }}
    >
      {children}
    </Link>
  );
}

export type Footer = { settingsUrl?: string; unsubPaymentsUrl?: string; unsubAllUrl?: string; note?: string };

/** Ivory page, logo, gold band, white card, footer with email settings and unsubscribe links. */
export function EmailShell({ appUrl, preview, children, footer }: { appUrl: string; preview: string; children: React.ReactNode; footer?: Footer }) {
  return (
    <Html lang="en">
      <Head />
      <Preview>{preview}</Preview>
      <Body style={{ background: c.ivory, margin: 0, padding: "24px 12px" }}>
        <Container style={{ maxWidth: "600px", margin: "0 auto" }}>
          <Section style={{ padding: "0 8px 14px" }}>
            <Img src={`${appUrl}/images/logo.png`} alt="MangalaMate" width="180" height="36" style={{ display: "block" }} />
          </Section>
          <Section style={{ height: "6px", background: `linear-gradient(90deg, ${c.red}, ${c.gold}, ${c.red})`, backgroundColor: c.gold, borderRadius: "6px 6px 0 0" }} />
          <Section style={{ background: "#FFFFFF", border: `1px solid ${c.line}`, borderTop: "none", borderRadius: "0 0 20px 20px", padding: "26px 24px" }}>
            {children}
          </Section>
          <Section style={{ padding: "18px 8px 0" }}>
            {footer?.note && <Text style={{ ...small, marginBottom: "8px" }}>{footer.note}</Text>}
            {(footer?.settingsUrl || footer?.unsubPaymentsUrl || footer?.unsubAllUrl) && (
              <Text style={small}>
                {[
                  footer.settingsUrl && (
                    <Link key="s" href={footer.settingsUrl} style={{ color: c.muted }}>
                      Email settings
                    </Link>
                  ),
                  footer.unsubPaymentsUrl && (
                    <Link key="p" href={footer.unsubPaymentsUrl} style={{ color: c.muted }}>
                      Stop payment reminders
                    </Link>
                  ),
                  footer.unsubAllUrl && (
                    <Link key="a" href={footer.unsubAllUrl} style={{ color: c.muted }}>
                      Unsubscribe from all
                    </Link>
                  ),
                ]
                  .filter(Boolean)
                  .flatMap((el, i) => (i ? [" · ", el] : [el]))}
              </Text>
            )}
            <Hr style={{ borderColor: c.line, margin: "14px 0" }} />
            <Text style={small}>MangalaMate · your wedding budget&apos;s best mate</Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}
