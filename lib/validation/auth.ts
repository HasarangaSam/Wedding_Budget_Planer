import { z } from "zod";

/** Form rules for register / sign in / reset. Pure: used by the forms and unit tests. */
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;

const name = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `Please add your ${label}.`)
    .max(40, `Your ${label} can be up to 40 letters.`);

export const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("That email doesn't look right. Please check it."));

const newPassword = z
  .string()
  .min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters.`)
  .max(PASSWORD_MAX, `Use ${PASSWORD_MAX} characters or fewer.`);

export const registerSchema = z.object({
  firstName: name("first name"),
  lastName: name("last name"),
  email: emailField,
  password: newPassword,
});

export const signInSchema = z.object({
  email: emailField,
  password: z.string().min(1, "Please enter your password."),
});

export const forgotSchema = z.object({ email: emailField });

export const resetSchema = z
  .object({ password: newPassword, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { message: "The two passwords don't match.", path: ["confirm"] });

export type FieldErrors = Partial<Record<string, string>>;

/** First message per field, ready to show under each input. */
export function fieldErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    out[key] ??= issue.message;
  }
  return out;
}

/** Friendly words for Better Auth error codes. */
export function authErrorMessage(code: string | undefined, status?: number): string {
  if (status === 429) return "Too many tries. Please wait a minute and try again.";
  switch (code) {
    case "INVALID_EMAIL_OR_PASSWORD":
      return "That email and password don't match. Please try again.";
    case "USER_ALREADY_EXISTS":
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return "There's already an account with this email. Try signing in instead.";
    case "PASSWORD_TOO_SHORT":
      return `Use at least ${PASSWORD_MIN} characters.`;
    case "PASSWORD_TOO_LONG":
      return `Use ${PASSWORD_MAX} characters or fewer.`;
    case "INVALID_EMAIL":
      return "That email doesn't look right. Please check it.";
    case "INVALID_TOKEN":
      return "This reset link has expired or was already used. Please ask for a new one.";
    default:
      return "Something went wrong. Please try again in a minute.";
  }
}
