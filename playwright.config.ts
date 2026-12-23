import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests run against a production build on port 3100 with its own throwaway
 * database (mangalamate_e2e), so your dev data on port 3000 is never touched.
 */
const PORT = 3100;
const BASE_URL = `http://localhost:${PORT}`;
/** Dry-run emails land here so tests can open invite and reminder links (a git-ignored folder). */
export const E2E_OUTBOX_DIR = ".e2e-outbox";
/** Test-only secrets for the e2e server. Not used anywhere else. */
export const E2E_CRON_SECRET = "e2e-cron-secret-only-for-tests";
export const E2E_MONGODB_URI = process.env.E2E_MONGODB_URI ?? "mongodb://localhost:27017/mangalamate_e2e";

export default defineConfig({
  testDir: "tests/e2e",
  globalSetup: "./tests/e2e/global-setup.ts",
  fullyParallel: false,
  workers: 1, // one server, one database; sign-up is rate limited
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["html", { open: "never" }], ["list"]] : "list",
  use: { baseURL: BASE_URL, trace: "retain-on-failure", screenshot: "only-on-failure" },
  projects: [
    { name: "phone", use: { ...devices["iPhone 13"], viewport: { width: 390, height: 844 } } },
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } } },
  ],
  webServer: {
    command: `pnpm build && pnpm start --port ${PORT}`,
    url: BASE_URL,
    timeout: 300_000,
    reuseExistingServer: !process.env.CI,
    env: {
      MONGODB_URI: E2E_MONGODB_URI,
      BETTER_AUTH_URL: BASE_URL,
      NEXT_PUBLIC_APP_URL: BASE_URL,
      EMAIL_DRY_RUN: "true",
      EMAIL_OUTBOX_DIR: E2E_OUTBOX_DIR,
      CRON_SECRET: E2E_CRON_SECRET,
      EMAIL_ACTION_SECRET: "e2e-email-action-secret-only-for-tests",
    },
  },
});
