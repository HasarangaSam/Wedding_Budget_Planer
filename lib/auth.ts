import "server-only";
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { nextCookies } from "better-auth/next-js";
import { authDb } from "@/lib/mongo-client";
import { sendResetPasswordEmail } from "@/lib/email/send";
import { PASSWORD_MAX, PASSWORD_MIN } from "@/lib/validation/auth";

const google =
  process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ? {
        google: {
          clientId: process.env.GOOGLE_CLIENT_ID,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          mapProfileToUser: (profile: { given_name?: string; family_name?: string }) => ({
            firstName: profile.given_name ?? "",
            lastName: profile.family_name ?? "",
          }),
        },
      }
    : undefined;

export const auth = betterAuth({
  appName: "MangalaMate",
  database: mongodbAdapter(authDb()),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: PASSWORD_MIN,
    maxPasswordLength: PASSWORD_MAX,
    autoSignIn: true, // signed in straight after registering
    // Personal app for one couple: no email verification step. Turn on if it opens to the public.
    requireEmailVerification: false,
    resetPasswordTokenExpiresIn: 60 * 60, // 1 hour
    revokeSessionsOnPasswordReset: true, // a reset signs out every other device
    sendResetPassword: async ({ user, url }) => {
      await sendResetPasswordEmail({ to: user.email, firstName: (user as { firstName?: string }).firstName, url });
    },
  },
  user: {
    additionalFields: {
      firstName: { type: "string", required: false, input: true },
      lastName: { type: "string", required: false, input: true },
    },
  },
  socialProviders: google,
  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 days: couples use this for months
    updateAge: 60 * 60 * 24,
  },
  rateLimit: { enabled: true },
  plugins: [
    nextCookies(), // must stay the LAST plugin
  ],
});

export const googleEnabled = Boolean(google);
