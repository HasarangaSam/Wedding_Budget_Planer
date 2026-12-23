import { readFile } from "node:fs/promises";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { E2E_CRON_SECRET, E2E_OUTBOX_DIR } from "../../playwright.config";

// Local test-only password for throwaway e2e accounts.
const PASSWORD = "e2e-Only-pass-2027";

/** Open a page and wait until React is running, so typed values aren't lost (WebKit loads slower). */
async function open(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
}

function inDays(n: number) {
  const d = new Date(Date.now() + n * 86_400_000);
  return d.toISOString().slice(0, 10);
}

/** Signed-in app pages: WCAG A/AA via axe, with motion reduced so nothing is mid-fade. */
async function expectAccessibleApp(page: Page) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  // Let the reduced-motion styles land (two frames) so nothing is scanned mid-fade.
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | ")}`)).toEqual([]);
  await page.emulateMedia({ reducedMotion: null });
}

/** The newest dry-run email to `to` whose subject matches. */
async function lastEmail(to: string, subject: RegExp) {
  let found: { to: string; subject: string; text: string } | undefined;
  await expect
    .poll(async () => {
      const lines = (await readFile(path.join(E2E_OUTBOX_DIR, "outbox.jsonl"), "utf8").catch(() => "")).split("\n").filter(Boolean);
      found = lines.map((l) => JSON.parse(l)).filter((m) => m.to === to && subject.test(m.subject)).at(-1);
      return Boolean(found);
    })
    .toBe(true);
  return found!;
}

/** In the plain-text email a button reads "Label https://…". */
function linkAfter(text: string, label: string) {
  const m = new RegExp(`${label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} (https?://\\S+)`).exec(text);
  if (!m) throw new Error(`No "${label}" link in the email`);
  return m[1];
}

async function register(page: Page, project: string) {
  const email = `e2e-${project}-${Date.now()}@mangalamate.test`;
  await open(page, "/register");
  // As if they tried "40L" for a Sinhala Buddhist wedding on the landing page first.
  await page.context().addCookies([{ name: "mm-try", value: encodeURIComponent(JSON.stringify({ budget: "40L", style: "sinhala-buddhist" })), url: new URL(page.url()).origin }]);
  await page.getByLabel("First name").fill("Nimali");
  await page.getByLabel("Last name").fill("Perera");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/onboarding/);
  return email;
}

async function onboard(page: Page) {
  const next = page.getByRole("button", { name: "Next" });
  // 1. Names
  await expect(page.getByLabel("Your first name")).toHaveValue("Nimali");
  await next.click();
  await expect(page.getByText("Please add your partner's name.")).toBeVisible();
  await page.getByLabel("Your partner's first name").fill("Kasun");
  await page.getByRole("button", { name: "The bride" }).click();
  await next.click();
  // 2. Date
  await page.getByLabel("Wedding date").fill(inDays(150));
  await expect(page.getByText(/150 days to go/)).toBeVisible();
  await next.click();
  // 3. Style (payers are all on by default): already picked from the landing page try-out
  await expect(page.getByRole("radio", { name: /Sinhala Buddhist/ })).toHaveAttribute("aria-checked", "true");
  await next.click();
  // 4. Events: keep the suggestions
  await expect(page.getByRole("heading", { name: "Which events are you planning?" })).toBeVisible();
  await next.click();
  // 5. Budget: the try-out's 40L is already in
  await expect(page.getByLabel("Total budget for all events")).toHaveValue("4,000,000");
  await expect(page.getByText("= 40 lakhs", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Build our budget" }).click();
  await expect(page).toHaveURL(/\/w\/[a-f0-9]{24}$/);
  expect((await page.context().cookies()).some((c) => c.name === "mm-try")).toBe(false); // used once, then gone
  await expect(page.getByRole("heading", { name: "Ayubowan, Nimali & Kasun!" })).toBeVisible();
}

async function addExpense(page: Page, o: { amount: string; category: string; status?: "Paid" | "Due later" }) {
  await page.getByRole("link", { name: "Add expense" }).click();
  const dialog = page.getByRole("dialog", { name: "Add an expense" });
  await expect(dialog).toBeVisible();
  await dialog.getByPlaceholder("0").fill(o.amount);
  await dialog.getByRole("button", { name: o.category, exact: true }).click();
  if (o.status) await dialog.getByRole("button", { name: o.status, exact: true }).click();
  await dialog.getByRole("button", { name: "Save expense" }).click();
  await expect(dialog.getByText("Saved!")).toBeVisible();
  await dialog.getByRole("button", { name: "Done" }).click();
  await expect(dialog).toBeHidden();
}

// One sign-up per device: the app allows only a few sign-ups a minute from one address.
test("register, set up the wedding, add expenses, mark one paid", async ({ page, browser }, info) => {
  test.setTimeout(120_000); // one long journey through every phase
  const ownerEmail = await register(page, info.project.name);
  await onboard(page);
  const home = page.url();

  const overview = page.getByRole("region", { name: "Budget overview" });
  await expect(overview.getByText("0%")).toBeVisible();
  await expect(page.getByText("Nothing to pay right now.")).toBeVisible();

  // A paid deposit for the hall: the ring and "Paid" move.
  await addExpense(page, { amount: "4L", category: "Venue & food" });
  await expect(overview.getByText("Rs. 400,000")).toBeVisible();
  await expect(overview.getByText("10%")).toBeVisible();

  // A balance due later shows in Up next; Mark paid moves it to paid.
  await addExpense(page, { amount: "150000", category: "Photography & video", status: "Due later" });
  const upNext = page.getByRole("region", { name: "Up next" });
  await expect(upNext.getByText("Rs. 150,000")).toBeVisible();
  await upNext.getByRole("button", { name: "Mark paid" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Lovely!" })).toBeVisible();
  await expect(overview.getByText("Rs. 550,000")).toBeVisible();

  // The budget page shows the category card.
  await page.getByRole("link", { name: "Budget", exact: true }).click();
  await expect(page.getByRole("link", { name: /Venue & food/ })).toContainText("Rs. 400,000");

  // Add expense as a full page (a refresh or shared link), with form checks.
  await open(page, `${home}/add`);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Save expense" }).click();
  await expect(page.getByText("Type the amount.")).toBeVisible();
  await expect(page.getByText("Pick a category.")).toBeVisible();
  await page.getByPlaceholder("0").fill("25k");
  await expect(page.getByText("= Rs. 25,000")).toBeVisible();
  await page.getByRole("button", { name: "Cake & kavili", exact: true }).click();
  await page.getByRole("button", { name: "Shared", exact: true }).click();
  await page.getByRole("button", { name: "Save expense" }).click();
  await expect(page.getByText("Saved!")).toBeVisible();
  await page.getByRole("link", { name: "Back to home" }).click();
  await expect(overview.getByText("Rs. 575,000")).toBeVisible();

  // Phase 2. A vendor with an advance (already paid) and a balance due tomorrow.
  await open(page, `${home}/vendors/new`);
  await page.getByLabel("Vendor name").fill("Test Photography");
  await page.getByRole("button", { name: "Photography & video", exact: true }).click();
  await page.getByLabel("Contract total (optional)").fill("2L");
  await page.getByRole("button", { name: "Advance + balance", exact: true }).click();
  await expect(page.getByText("Adds up to Rs. 200,000")).toBeVisible();
  await page.getByRole("checkbox", { name: "Already paid" }).first().check();
  await page.getByLabel("Due on").fill(inDays(1));
  await page.getByRole("button", { name: "Save vendor" }).click();
  await expect(page.getByRole("heading", { name: "Test Photography" })).toBeVisible();
  await expect(page.getByText("Rs. 140,000").first()).toBeVisible();

  // The Payments timeline lists the balance; snooze its reminder for a week.
  await open(page, `${home}/payments`);
  const balance = page.getByRole("listitem").filter({ hasText: "Test Photography" }).filter({ hasText: "Balance" });
  await expect(balance).toContainText("Rs. 140,000");
  await balance.getByRole("button", { name: "Remind me later" }).click();
  await balance.getByRole("button", { name: "In a week" }).click();
  await expect(balance.getByRole("status")).toContainText("Snoozed until");

  // The calendar view opens on this month.
  await page.getByRole("link", { name: "Calendar" }).click();
  await expect(page.getByRole("link", { name: "Next month" })).toBeVisible();

  // Receipts: the four paid payments have no proof yet; "Add proof" opens the upload box for one.
  await open(page, `${home}/receipts`);
  await expect(page.getByText("4 paid payments have no proof yet")).toBeVisible();
  await page.getByRole("link", { name: "Add proof" }).first().click();
  await expect(page.getByRole("heading", { name: "Add proof" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Take a photo" })).toBeVisible();

  // The home feed shows what happened.
  await open(page, home);
  await expect(page.getByRole("region", { name: "Recent activity" })).toContainText("Nimali added a vendor: Test Photography");
  await expectAccessibleApp(page);
  await open(page, `${home}/payments`);
  await expectAccessibleApp(page);

  // Phase 3. Add a pre-shoot event, add an expense for it, tag an older payment, then remove the event.
  await open(page, `${home}/events`);
  await expect(page.getByRole("link", { name: /Wedding day/ })).toBeVisible();
  await page.getByRole("link", { name: "+ Add an event" }).click();
  await page.getByRole("button", { name: "Pre-shoot", exact: true }).click();
  await expect(page.getByLabel("Name")).toHaveValue("Pre-shoot");
  await page.getByLabel("Date").fill(inDays(30));
  await page.getByLabel("Guests (optional)").fill("12");
  await page.getByRole("button", { name: "Add event" }).click();
  await expect(page.getByRole("heading", { name: "Pre-shoot", level: 1 })).toBeVisible();
  await expect(page.getByText("30 days to go")).toBeVisible();

  // "+ Add expense" on the event page picks the event for you.
  await page.waitForLoadState("networkidle");
  await page.getByRole("link", { name: "+ Add expense" }).click();
  const dialog = page.getByRole("dialog", { name: "Add an expense" });
  await expect(dialog.getByRole("group", { name: "Event" }).getByRole("button", { name: "Pre-shoot" })).toHaveAttribute("aria-pressed", "true");
  await dialog.getByPlaceholder("0").fill("30k");
  await dialog.getByRole("button", { name: "Photography & video", exact: true }).click();
  await dialog.getByRole("button", { name: "Save expense" }).click();
  await expect(dialog.getByText("Saved!")).toBeVisible();
  await dialog.getByRole("button", { name: "Done" }).click();
  await expect(dialog).toBeHidden();
  const forEvent = page.getByRole("region", { name: "Payments for this event" });
  await expect(forEvent).toContainText("Rs. 30,000");

  // Tag the earlier Cake & kavili payment to the pre-shoot too.
  await page.getByText("Tag other payments").click();
  await page.getByRole("button", { name: /^Tag to Pre-shoot: Cake & kavili/ }).click();
  await expect(forEvent).toContainText("Cake & kavili");
  await expect(page.getByRole("region", { name: "Event", exact: true })).toContainText("Rs. 55,000");

  // Removing the event keeps its payments; the wedding day can't be removed.
  await page.getByRole("button", { name: "Remove event" }).click();
  await page.getByRole("button", { name: "Yes, remove" }).click();
  await expect(page).toHaveURL(/\/events$/);
  await expect(page.getByRole("link", { name: /Pre-shoot/ })).toHaveCount(0);
  await page.getByRole("link", { name: /Wedding day/ }).click();
  await expect(page.getByRole("heading", { name: /Wedding day/, level: 1 })).toBeVisible();
  await expect(page.getByRole("button", { name: "Remove event" })).toHaveCount(0);

  // Phase 4. A payment due tomorrow → the 7:30 reminder email → its "Mark as paid" link → confirm.
  await open(page, home);
  await page.getByRole("link", { name: "Add expense" }).click();
  const add = page.getByRole("dialog", { name: "Add an expense" });
  await add.getByPlaceholder("0").fill("75k");
  await add.getByRole("button", { name: "Décor & Poruwa", exact: true }).click();
  await add.getByRole("button", { name: "Due later", exact: true }).click();
  await add.getByLabel("Due date").fill(inDays(1));
  await add.getByRole("button", { name: "Save expense" }).click();
  await expect(add.getByText("Saved!")).toBeVisible();
  await add.getByRole("button", { name: "Done" }).click();

  expect((await page.request.get("/api/cron/reminders")).status()).toBe(401);
  const run = await page.request.get("/api/cron/reminders", { headers: { authorization: `Bearer ${E2E_CRON_SECRET}` } });
  expect(run.status()).toBe(200);
  const reminder = await lastEmail(ownerEmail, /Rs\. 75,000 to Décor & Poruwa/);
  await page.goto(linkAfter(reminder.text, "Mark as paid"));
  await expect(page.getByRole("heading", { name: "Mark this as paid?" })).toBeVisible();
  await page.getByRole("button", { name: "Yes, mark as paid" }).click();
  await expect(page.getByRole("heading", { name: "It's paid!" })).toBeVisible();
  // Running the job again the same day sends nothing new.
  const again = await (await page.request.get("/api/cron/reminders", { headers: { authorization: `Bearer ${E2E_CRON_SECRET}` } })).json();
  expect(again.sent).toBe(0);

  // Invite a parent who can view; they sign up from the email link and join.
  await open(page, `${home}/settings`);
  const guestEmail = `e2e-guest-${info.project.name}-${Date.now()}@mangalamate.test`;
  await page.getByPlaceholder("e.g. kasun@gmail.com").fill(guestEmail);
  await page.getByRole("button", { name: /^Can view/ }).click();
  await page.getByRole("button", { name: "Send invite" }).click();
  await expect(page.getByText(`Invite sent to ${guestEmail}.`)).toBeVisible();
  const invite = await lastEmail(guestEmail, /invited you/);

  const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch, baseURL } = info.project.use;
  const guestContext = await browser.newContext({ viewport, userAgent, deviceScaleFactor, isMobile, hasTouch, baseURL });
  const guest = await guestContext.newPage();
  await guest.goto(linkAfter(invite.text, "Join the wedding"));
  await guest.waitForLoadState("networkidle");
  await expect(guest.getByText("Join Nimali & Kasun's wedding")).toBeVisible();
  await guest.getByRole("link", { name: "Create an account" }).click();
  await guest.waitForLoadState("networkidle");
  await guest.getByLabel("First name").fill("Amma");
  await guest.getByLabel("Last name").fill("Perera");
  await guest.getByLabel("Email").fill(guestEmail);
  await guest.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await guest.getByRole("button", { name: "Create account" }).click();
  await expect(guest).toHaveURL(/\/invite\//);
  await guest.waitForLoadState("networkidle");
  await guest.getByRole("button", { name: "Join the wedding" }).click();
  await expect(guest).toHaveURL(/\/w\/[a-f0-9]{24}$/);
  await expect(guest.getByRole("link", { name: "Add expense" })).toHaveCount(0); // viewers can't add
  await guestContext.close();

  await page.reload();
  await expect(page.getByRole("region", { name: "People" })).toContainText("Amma");

  // Phase 5. Owner settings: details, payers, spreadsheet, then delete the wedding.
  const details = page.getByRole("region", { name: "Wedding details" });
  await details.getByLabel("About how many guests?").fill("280");
  await details.getByRole("button", { name: "3 days before" }).click();
  await details.getByRole("button", { name: "Save details" }).click();
  await expect(details.getByText("Saved.")).toBeVisible();

  const payers = page.getByRole("region", { name: "Who's paying" });
  await payers.getByRole("button", { name: "+ Add a payer" }).click();
  await payers.getByRole("textbox").last().fill("Uncle Sunil");
  await payers.getByRole("button", { name: "Save payers" }).click();
  await expect(payers.getByText("Payers saved.")).toBeVisible();

  const csv = await page.context().request.get(`${home.replace(/\/w\//, "/api/export/")}`);
  const text = await csv.text();
  expect(csv.status()).toBe(200);
  expect(text).toContain("Status,Due date,Paid on,Category");
  expect(text).toContain("75000.00");
  expect(csv.headers()["content-disposition"]).toMatch(/nimali-kasun-budget-\d{4}-\d{2}-\d{2}\.csv/);

  await page.reload();
  await expectAccessibleApp(page);

  const data = page.getByRole("region", { name: "Your data" });
  await data.getByRole("button", { name: "Delete this wedding…" }).click();
  const forever = data.getByRole("button", { name: "Delete forever" });
  await expect(forever).toBeDisabled();
  await data.getByLabel("Type delete to confirm").fill("delete");
  await forever.click();
  await expect(page).toHaveURL(/\/onboarding/);
  expect((await page.request.get(home)).status()).toBe(404);
});
