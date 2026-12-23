import "server-only";
import nodemailer, { type Transporter } from "nodemailer";

/**
 * Email goes out through the couple's own Gmail account over SMTP (Nodemailer).
 * Needs GMAIL_USER and GMAIL_APP_PASSWORD (a 16-character Google App Password,
 * which needs 2-Step Verification on that account). Gmail always sends from
 * GMAIL_USER, and allows about 500 recipients a day: plenty for one wedding.
 */
const dryRun = () =>
  process.env.EMAIL_DRY_RUN === "true" || !process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD;

let transporter: Transporter | null = null;
function smtp() {
  transporter ??= nodemailer.createTransport({
    service: "gmail",
    auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD },
  });
  return transporter;
}

type Mail = { to: string; subject: string; html: string; text: string; headers?: Record<string, string> };

/** Sends through Gmail, or logs to the server console when EMAIL_DRY_RUN=true or Gmail isn't set up. */
export async function sendMail(mail: Mail): Promise<{ id: string }> {
  if (dryRun()) {
    console.info(`\n[email dry run] to=${mail.to}\nsubject: ${mail.subject}\n${mail.text}\n`);
    return { id: "dry-run" };
  }
  const info = await smtp().sendMail({
    from: { name: process.env.EMAIL_FROM_NAME || "MangalaMate", address: process.env.GMAIL_USER! },
    to: mail.to,
    subject: mail.subject,
    html: mail.html,
    text: mail.text,
    headers: mail.headers,
  });
  return { id: info.messageId };
}

/** Sign-in link email. Replaced by the React Email template in Phase 4. */
export async function sendMagicLinkEmail({ to, url }: { to: string; url: string }) {
  const safeUrl = url.replace(/"/g, "&quot;");
  await sendMail({
    to,
    subject: "Your MangalaMate sign-in link",
    text: `Hi! Tap this link to sign in to MangalaMate. It works for 15 minutes.\n\n${url}\n\nIf you didn't ask for this, you can ignore this email.`,
    html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;background:#FBF6EC;color:#2B1A12">
<h1 style="font-family:Georgia,serif;color:#8C1C13;margin:0 0 12px">Sign in to MangalaMate</h1>
<p style="font-size:16px;line-height:1.5">Tap the button to sign in. The link works for 15 minutes.</p>
<p><a href="${safeUrl}" style="display:inline-block;background:#8C1C13;color:#fff;text-decoration:none;font-weight:bold;padding:14px 24px;border-radius:999px">Sign in</a></p>
<p style="font-size:13px;color:#6B5444">If you didn't ask for this, you can ignore this email.</p></div>`,
  });
}
