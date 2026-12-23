import "server-only";
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { magicLink } from "better-auth/plugins";
import { nextCookies } from "better-auth/next-js";
import { authDb } from "@/lib/mongo-client";
import { sendMagicLinkEmail } from "@/lib/email/send";

const google =
  process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ? { google: { clientId: process.env.GOOGLE_CLIENT_ID, clientSecret: process.env.GOOGLE_CLIENT_SECRET } }
    : undefined;

export const auth = betterAuth({
  appName: "MangalaMate",
  database: mongodbAdapter(authDb()),
  socialProviders: google,
  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 days: couples use this for months
    updateAge: 60 * 60 * 24,
  },
  rateLimit: { enabled: true },
  plugins: [
    magicLink({
      expiresIn: 60 * 15,
      sendMagicLink: async ({ email, url }) => sendMagicLinkEmail({ to: email, url }),
    }),
    nextCookies(), // must stay the LAST plugin
  ],
});

export const googleEnabled = Boolean(google);
