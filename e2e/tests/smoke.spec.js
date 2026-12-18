// Smoke tests: each page loads without uncaught errors, and the PDF.js module is reachable.
const { test, expect } = require("@playwright/test");

function trackPageErrors(page) {
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  return errors;
}

test("home page loads and shows the bottom tabs", async ({ page }) => {
  const errors = trackPageErrors(page);
  await page.goto("/");
  await expect(page).toHaveTitle(/واجبات/);
  await expect(page.locator('[data-tab="files"]').first()).toBeVisible();
  expect(errors).toEqual([]);
});

test("files page renders its content", async ({ page }) => {
  const errors = trackPageErrors(page);
  await page.goto("/files/");
  await expect(page.locator("#wjf-root :visible").first()).toBeVisible({ timeout: 15_000 });
  expect(errors).toEqual([]);
});

test("timetable tab loads without errors", async ({ page }) => {
  const errors = trackPageErrors(page);
  await page.goto("/");
  await page.locator('[data-tab="gen"]').first().click();
  await expect(page.locator("#view-gen")).toHaveClass(/\bon\b/);
  await expect(page.locator("#gen .sheet")).toBeVisible();
  await page.waitForTimeout(500);
  expect(errors).toEqual([]);
});

test("PDF.js 4.10.38 ES module loads from the CDN", async ({ page }) => {
  await page.goto("/files/");
  const kind = await page.evaluate(() =>
    import("https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs").then((m) => typeof m.getDocument)
  );
  expect(kind).toBe("function");
});
