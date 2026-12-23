import "server-only";
import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";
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
    // Playwright reads links from here. Only with dry run on and EMAIL_OUTBOX_DIR set (the e2e server sets it).
    const outbox = process.env.EMAIL_OUTBOX_DIR;
    if (outbox) {
      await mkdir(outbox, { recursive: true });
      await appendFile(path.join(outbox, "outbox.jsonl"), JSON.stringify({ to: mail.to, subject: mail.subject, text: mail.text }) + "\n");
    }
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
