import "server-only";
import { createHash } from "node:crypto";
import ResetPassword from "@/emails/ResetPassword";
import { appUrl, deliver } from "@/lib/email/deliver";

/** Password reset email (Better Auth calls this). Logged once per reset link. */
export async function sendResetPasswordEmail({ to, userId, firstName, url, token }: { to: string; userId: string; firstName?: string; url: string; token: string }) {
  const key = `reset/${createHash("sha256").update(token).digest("hex").slice(0, 40)}`;
  await deliver({
    key,
    type: "password-reset",
    to,
    userId,
    subject: "Reset your MangalaMate password",
    email: <ResetPassword appUrl={appUrl()} firstName={firstName} url={url} />,
  });
}
