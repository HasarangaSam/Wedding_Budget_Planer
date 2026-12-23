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

test("landing page: promise, demo, questions, and a way in", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Your wedding budget's best mate.");
  await expect(page.getByRole("link", { name: "Start free" })).toHaveAttribute("href", "/register");
  await expect(page.locator("body")).not.toContainText(/\+\+|guest slider|per-plate/i); // dropped features (D15)

  // The hero's live budget: lakhs parse, the style changes the split, and the try-out carries over.
  const amount = page.getByRole("textbox", { name: /what's your total budget/ });
  await amount.fill("25 lakhs");
  await expect(page.getByText("= Rs. 2,500,000 · 25 lakhs")).toBeVisible();
  await page.getByRole("radio", { name: "Muslim" }).click();
  await expect(page.getByRole("radio", { name: "Muslim" })).toHaveAttribute("aria-checked", "true");
  await expect(page.getByText("Rs. 1,100,000")).toBeVisible(); // venue & food is 44% for this style
  await amount.fill("lots");
  await expect(page.getByText(/Type it the way you say it/)).toBeVisible();
  await amount.fill("25L");

  // Spreadsheet vs cards
  await page.getByRole("tab", { name: "In MangalaMate" }).click();
  await expect(page.getByRole("tabpanel")).toContainText("Next: 2nd payment Rs. 750,000");

  // A reminder email you can press
  await page.getByRole("button", { name: "Mark as paid" }).click();
  await expect(page.getByText("Marked as paid. Your budget ring just moved.")).toBeVisible();

  const how = page.getByRole("region", { name: /From a 50k advance/ });
  await how.getByRole("button", { name: /Snap the receipt/ }).click();
  await expect(how.getByRole("button", { name: /Snap the receipt/ })).toHaveAttribute("aria-current", "step");

  await page.getByText("Who can see our receipts?").click();
  await expect(page.getByText("Only the people you invite to your wedding.")).toBeVisible();
  await expectAccessible(page);

  await page.getByRole("button", { name: "Start with this budget" }).click();
  await expect(page).toHaveURL(/\/register$/);
  const tried = (await page.context().cookies()).find((c) => c.name === "mm-try");
  expect(decodeURIComponent(tried?.value ?? "")).toBe(JSON.stringify({ budget: "25L", style: "muslim" }));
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
