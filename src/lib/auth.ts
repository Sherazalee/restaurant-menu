
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "@/lib/db";

const configuredUrl =
  process.env.BETTER_AUTH_URL ||
  process.env.NEXT_PUBLIC_APP_URL;

if (!configuredUrl) {
  throw new Error(
    "BETTER_AUTH_URL must be configured in the deployment environment."
  );
}

const appUrl = configuredUrl.replace(/\/+$/, "");

const trustedOrigins = [
  appUrl,
  ...(process.env.NEXT_PUBLIC_APP_URL
    ? [process.env.NEXT_PUBLIC_APP_URL.replace(/\/+$/, "")]
    : []),
  ...(process.env.NODE_ENV === "development"
    ? ["http://localhost:3000"]
    : []),
];

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
  }),

  appName: "Morrow & Thyme",

  baseURL: appUrl,

  secret: process.env.BETTER_AUTH_SECRET,

  trustedOrigins: [...new Set(trustedOrigins)],

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
  },

  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        input: false,
        defaultValue: "customer",
      },
    },
  },

  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
});
