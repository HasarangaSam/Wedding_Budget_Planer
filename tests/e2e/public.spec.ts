import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/** WCAG 2.1 A/AA checks with axe. Motion is reduced so scroll animations don't fade text mid-check. */
async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const summary = results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | ")}`);
  expect(summary).toEqual([]);
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

/** Bring a tour step to the middle of the screen, where it takes over the desktop phone. */
async function toStep(page: Page, id: string) {
  await page.locator(`#step-${id}`).evaluate((el) => el.scrollIntoView({ block: "center" }));
}

test("landing page: the whole journey works on one demo wedding", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Your wedding budget's best mate.");
  await expect(page.getByRole("link", { name: "Start free" })).toHaveAttribute("href", "/register");
  await expect(page.locator("body")).not.toContainText(/\+\+|guest slider|per-plate/i); // dropped features (D15)

  // 1. Set up: lakhs parse, the style changes the split
  await toStep(page, "setup");
  const setup = page.getByRole("region", { name: "Demo: Tell us about your wedding" });
  await setup.getByRole("textbox", { name: "Total budget for all events" }).fill("25 lakhs");
  await expect(setup.getByText("= Rs. 2,500,000 · 25 lakhs")).toBeVisible();
  await setup.getByRole("button", { name: "40L" }).click();
  await setup.getByRole("radio", { name: "Muslim" }).click();
  await expect(setup.getByText("Rs. 1,760,000")).toBeVisible(); // venue & food is 44% for this style

  // 2. Vendors: a schedule payment marked paid
  await toStep(page, "vendors");
  const vendors = page.getByRole("region", { name: "Demo: Add your vendors and their payment plans" });
  await vendors.getByRole("button", { name: "Shiran Photography" }).click();
  await vendors.getByRole("button", { name: "Mark paid: Balance for Shiran Photography" }).click();
  await expect(vendors.getByText("Fully paid")).toBeVisible();

  // 3. Add an expense
  await toStep(page, "add");
  const add = page.getByRole("region", { name: "Demo: Add an expense in seconds" });
  await add.getByRole("button", { name: "Save expense" }).click();
  await expect(add.getByRole("status")).toHaveText("Rs. 50,000 for Music & drummers");

  // 4. The reminder email: confirm before anything changes
  await toStep(page, "remind");
  const remind = page.getByRole("region", { name: "Demo: An email before every payment" });
  await expect(remind.getByText("Rs. 600,000 to Lotus Grand Hotel is due in 7 days")).toBeVisible();
  await remind.getByRole("button", { name: "Mark as paid" }).click();
  await remind.getByRole("button", { name: "Yes, mark as paid" }).click();
  await expect(remind.getByRole("status")).toHaveText("Paid. Lotus Grand Hotel is updated everywhere.");

  // 5. Proof links to a paid payment that had none
  await toStep(page, "proof");
  const proof = page.getByRole("region", { name: "Demo: Snap the receipt or the bank slip" });
  await proof.getByRole("button", { name: "Add proof" }).click();
  await proof.getByRole("button", { name: "Take a photo" }).click();
  await expect(proof.getByText(/payments have no proof yet/)).toBeVisible();

  // 6. Home adds it all up: Rs. 1,012,500 + 75,000 + 50,000 + 600,000 paid of 40 lakhs
  await toStep(page, "home");
  const home = page.getByRole("region", { name: "Demo: Your whole wedding at a glance" });
  await expect(home.getByText("Rs. 1,737,500")).toBeVisible();
  await home.getByRole("button", { name: /over plan/ }).click();
  await expect(home.getByRole("status")).toContainText("Moved Rs. 115,000 to Photography & video.");

  // 7. Events and both families
  await toStep(page, "families");
  await expect(page.getByRole("region", { name: "Demo: Every event, both families" }).getByText("Who's paying")).toBeVisible();

  // 8. Together: invite someone, and the activity shows what happened
  await toStep(page, "together");
  const together = page.getByRole("region", { name: "Demo: Plan it together" });
  await together.getByRole("textbox", { name: "Invite someone" }).fill("Thaththa");
  await together.getByRole("button", { name: "Send invite" }).click();
  await expect(together.getByText("Invite sent")).toBeVisible();
  await expect(together.getByText("You invited Thaththa")).toBeVisible();

  // The step bar follows along
  await expect(page.getByRole("navigation", { name: "Tour steps" }).getByRole("link", { name: /Together/ })).toHaveAttribute("aria-current", "step");

  await page.getByText("Who can see our receipts?").click();
  await expect(page.getByText("Only the people you invite to your wedding.")).toBeVisible();
  await expectAccessible(page);

  // The try-out carries over to sign-up
  await toStep(page, "setup");
  await page.getByRole("button", { name: "Start with this budget" }).click();
  await expect(page).toHaveURL(/\/register$/);
  const tried = (await page.context().cookies()).find((c) => c.name === "mm-try");
  expect(decodeURIComponent(tried?.value ?? "")).toBe(JSON.stringify({ budget: "40L", style: "muslim" }));
  await expect(page.getByRole("link", { name: "privacy policy" })).toHaveAttribute("href", "/privacy");
  await expectAccessible(page);
});

for (const path of ["/privacy", "/terms", "/sign-in", "/forgot-password"]) {
  test(`${path} is accessible`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expectAccessible(page);
  });
}
