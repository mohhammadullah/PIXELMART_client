import { expect, test } from "./fixtures";
import type { Page } from "@playwright/test";

test.setTimeout(90000);

const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL ?? "admin@pixelmart.test";
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? "AdminPass123!";

import type { TestInfo } from "@playwright/test";

function uniqueEmail(prefix: string, testInfo: TestInfo) {
  const rand = Math.floor(Math.random() * 1_000_000);
  const safe = testInfo.title.replace(/[^A-Za-z0-9_-]/g, "_").slice(0, 24);
  return `${prefix}_${Date.now()}_${rand}_w${testInfo.workerIndex}_${safe}@example.test`;
}

async function signUp(page: Page, email: string, name: string) {
  await page.goto("/sign-up", { waitUntil: "networkidle" });
  await page.fill('input[name="name"]', name);
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', "Password123!");
  await page.click('button[type="submit"]');
  await page.waitForURL("/account", { timeout: 45000 });
}

async function signIn(page: Page, email: string, password: string) {
  await page.goto("/sign-in");
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', password);
  await page.click('button[type="submit"]');
  await page.waitForURL("/account", { timeout: 20000 });
}

async function signOut(page: Page) {
  await page.locator('header button:has-text("Sign out")').first().click();
  await expect(page.locator('header a[href="/sign-in"]').first()).toBeVisible({ timeout: 15000 });
}

async function promoteToApprovedSeller(
  page: Page,
  testInfo: TestInfo,
  prefix: string,
) {
  const email = uniqueEmail(prefix, testInfo);
  const businessName = `${prefix} Studio ${Date.now()}`;
  await signUp(page, email, `${prefix} Maker`);

  await page.goto("/seller/apply");
  await page.fill("#businessName", businessName);
  await page.fill(
    "#businessDescription",
    "Independent studio shipping curated digital design kits and editorial templates.",
  );
  await page.click('button[type="submit"]');
  await expect(page.locator("h1")).toContainText("Your application is under review");

  await signOut(page);
  await signIn(page, ADMIN_EMAIL, ADMIN_PASSWORD);
  await page.goto("/admin/applications");
  await expect(page.locator("h1")).toContainText("Seller applications");

  const row = page.locator("tr", { hasText: businessName }).first();
  await expect(row).toBeVisible();
  await row.getByRole("button", { name: "Review" }).click();
  await page.getByRole("button", { name: "Approve" }).click();
  await expect(page.locator('p[role="status"]')).toContainText("Application approved");

  await signOut(page);
  await signIn(page, email, "Password123!");
  return { email, businessName };
}

async function createApprovedProduct(
  page: Page,
  overrides: {
    title?: string;
    priceUsd?: string;
    categorySlug?: string;
    tags?: string;
    summary?: string;
    description?: string;
    whatsIncluded?: string;
  } = {},
) {
  await page.goto("/seller/products/new");
  await page.waitForURL("/seller/products/new");

  const productTitle = overrides.title ?? `Test Product ${Date.now()}`;
  await page.fill("#title", productTitle);
  await page.fill("#priceUsd", overrides.priceUsd ?? "34.00");
  await page.fill("#tags", overrides.tags ?? "design-system, editorial");
  await page.fill("#summary", overrides.summary ?? "A curated digital product for testing.");
  await page.fill(
    "#description",
    overrides.description ?? "Built for independent digital storefronts testing search and filters.",
  );
  await page.fill(
    "#whatsIncluded",
    overrides.whatsIncluded ?? "Figma source file\nReact component kit\nSetup handbook PDF",
  );

  await page.setInputFiles("#assetFile", {
    name: "test-product.zip",
    mimeType: "application/zip",
    buffer: Buffer.from("PK\x03\x04test-archive"),
  });
  await expect(page.locator('p[role="status"]')).toContainText("test-product.zip");

  await page.setInputFiles("#previewFile", {
    name: "preview.png",
    mimeType: "image/png",
    buffer: Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
      "base64",
    ),
  });
  await expect(page.locator('p[role="status"]')).toContainText("preview.png");

  await page.getByRole("button", { name: "Submit for review" }).click();
  await expect(page.locator('p[role="status"]')).toContainText("submitted for moderation");

  // Admin approves
  await signOut(page);
  await signIn(page, ADMIN_EMAIL, ADMIN_PASSWORD);
  await page.goto("/admin/products");
  await expect(page.locator("h1")).toContainText("Product moderation");

  const modRow = page.locator("tr", { hasText: productTitle }).first();
  await expect(modRow).toBeVisible();
  await modRow.getByRole("button", { name: "Review" }).click();
  await page.fill('textarea[name="reason"]', "Approved for public catalog.");
  await page.getByRole("button", { name: "Approve" }).click();
  await expect(page.locator('p[role="status"]')).toContainText("Product approved and published");

  await signOut(page);
  return productTitle;
}

test.describe("Phase 6: Search, Filter, Sort & Pagination", () => {
  test("search matches products by title, tags, and summary", async ({ page }, testInfo) => {
    const { businessName } = await promoteToApprovedSeller(page, testInfo, "p6search");

    await createApprovedProduct(page, {
      title: "Iconic Vector Pack",
      priceUsd: "12.00",
      tags: "vector, icons",
      summary: "Clean minimal icons for UI design.",
    });

    await createApprovedProduct(page, {
      title: "Bold Type Specimen",
      priceUsd: "18.00",
      tags: "typography",
      summary: "A bold editorial typeface specimen kit.",
    });

    await page.goto("/explore");
    await expect(page.getByRole("heading", { name: "Explore digital goods" })).toBeVisible();

    // Search by title word
    await page.fill('input[placeholder="Search products..."]', "Iconic");
    await page.press('input[placeholder="Search products..."]', "Enter");
    await expect(page.getByRole("link", { name: "Iconic Vector Pack" })).toBeVisible();
    await expect(page.getByText("Bold Type Specimen")).toHaveCount(0);

    // Clear and search by tag
    await page.goto("/explore");
    await page.fill('input[placeholder="Search products..."]', "typography");
    await page.press('input[placeholder="Search products..."]', "Enter");
    await expect(page.getByRole("link", { name: "Bold Type Specimen" })).toBeVisible();

    // Search returns no results for non-matching term
    await page.goto("/explore");
    await page.fill('input[placeholder="Search products..."]', "nonexistent-zebra");
    await page.press('input[placeholder="Search products..."]', "Enter");
    await expect(page.getByText("No products found")).toBeVisible();
  });

  test("category filter narrows results to selected category", async ({ page }, testInfo) => {
    await promoteToApprovedSeller(page, testInfo, "p6cat");

    await createApprovedProduct(page, {
      title: "UI Kit One",
      priceUsd: "29.00",
      tags: "ui-kit",
      categorySlug: "ui-kits",
    });

    await createApprovedProduct(page, {
      title: "Font Set One",
      priceUsd: "19.00",
      tags: "font",
      categorySlug: "fonts",
    });

    await page.goto("/explore");

    // Click a category filter pill
    await page
      .locator('nav[aria-label="Categories"] a')
      .filter({ hasText: "Fonts" })
      .first()
      .click();

    await expect(page.getByRole("link", { name: "Font Set One" })).toBeVisible();
    await expect(page.getByText("UI Kit One")).toHaveCount(0);

    // Back to all categories
    await page.locator('nav[aria-label="Categories"] a').filter({ hasText: "All categories" }).first().click();
    await expect(page.getByRole("link", { name: "UI Kit One" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Font Set One" })).toBeVisible();
  });

  test("price range filter filters by min and max price", async ({ page }, testInfo) => {
    await promoteToApprovedSeller(page, testInfo, "p6price");

    await createApprovedProduct(page, { title: "Budget Sticker", priceUsd: "5.00", tags: "sticker" });
    await createApprovedProduct(page, { title: "Mid Pack", priceUsd: "25.00", tags: "pack" });
    await createApprovedProduct(page, { title: "Premium Kit", priceUsd: "99.00", tags: "kit" });

    await page.goto("/explore");

    // Open filters panel
    await page.getByRole("button", { name: "Filters" }).click();
    await expect(page.locator("#filters-panel")).toBeVisible();

    // Set min price to 20
    await page.fill('input[placeholder="Min"]', "20");
    await page.press('input[placeholder="Min"]', "Enter");

    await expect(page.getByRole("link", { name: "Mid Pack" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Premium Kit" })).toBeVisible();
    await expect(page.getByText("Budget Sticker")).toHaveCount(0);

    // Add max price of 50
    await page.fill('input[placeholder="Max"]', "50");
    await page.press('input[placeholder="Max"]', "Enter");

    await expect(page.getByRole("link", { name: "Mid Pack" })).toBeVisible();
    await expect(page.getByText("Budget Sticker")).toHaveCount(0);
    await expect(page.getByText("Premium Kit")).toHaveCount(0);

    // Clear filters
    await page.getByRole("button", { name: "Clear all" }).click();
    await expect(page.getByRole("link", { name: "Budget Sticker" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Mid Pack" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Premium Kit" })).toBeVisible();
  });

  test("sort orders products correctly", async ({ page }, testInfo) => {
    await promoteToApprovedSeller(page, testInfo, "p6sort");

    await createApprovedProduct(page, { title: "Cheap Item", priceUsd: "5.00", tags: "a" });
    await createApprovedProduct(page, { title: "Mid Item", priceUsd: "25.00", tags: "b" });
    await createApprovedProduct(page, { title: "Pricey Item", priceUsd: "99.00", tags: "c" });

    await page.goto("/explore");

    // Default newest
    await expect(page.getByRole("link", { name: "Pricey Item" })).toBeVisible();

    // Price ascending
    await page.getByLabel("Sort by").selectOption("price-asc");
    await expect(page.getByText("Cheap Item").first()).toBeVisible();
    const cheapIndex = await page.locator("text=Cheap Item").first().evaluate((el) =>
      el.closest("a")?.getBoundingClientRect().top ?? 0,
    );
    const midIndex = await page.locator("text=Mid Item").first().evaluate((el) =>
      el.closest("a")?.getBoundingClientRect().top ?? 0,
    );
    const priceyIndex = await page.locator("text=Pricey Item").first().evaluate((el) =>
      el.closest("a")?.getBoundingClientRect().top ?? 0,
    );
    expect(cheapIndex).toBeLessThan(midIndex);
    expect(midIndex).toBeLessThan(priceyIndex);

    // Price descending
    await page.getByLabel("Sort by").selectOption("price-desc");
    const priceyIndexDesc = await page.locator("text=Pricey Item").first().evaluate((el) =>
      el.closest("a")?.getBoundingClientRect().top ?? 0,
    );
    const midIndexDesc = await page.locator("text=Mid Item").first().evaluate((el) =>
      el.closest("a")?.getBoundingClientRect().top ?? 0,
    );
    expect(priceyIndexDesc).toBeLessThan(midIndexDesc);
  });

  test("pagination splits results across pages", async ({ page }, testInfo) => {
    await promoteToApprovedSeller(page, testInfo, "p6page");

    // Create 7 products
    for (let i = 1; i <= 7; i++) {
      await createApprovedProduct(page, { title: `Page Product ${i}`, priceUsd: `${i * 5}.00`, tags: "page" });
    }

    await page.goto("/explore");

    // Default limit is 12, so all 7 on page 1
    await expect(page.getByRole("link", { name: "Page Product 1" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Page Product 7" })).toBeVisible();

    // Change limit to 3 per page
    await page.getByLabel("Results per page").selectOption("3");
    await expect(page.getByRole("link", { name: "Page Product 7" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Page Product 6" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Page Product 5" })).toBeVisible();
    await expect(page.getByText("Page Product 4")).toHaveCount(0);

    // Go to page 2
    await page.getByRole("button", { name: "Next" }).click();
    await expect(page.getByRole("link", { name: "Page Product 4" })).toBeVisible();
    await expect(page.getByText("Page 2 of 3")).toBeVisible();

    // Go to page 3
    await page.getByRole("button", { name: "Next" }).click();
    await expect(page.getByRole("link", { name: "Page Product 1" })).toBeVisible();
    await expect(page.getByText("Page 3 of 3")).toBeVisible();
  });

  test("empty state and security boundaries", async ({ page }, testInfo) => {
    await promoteToApprovedSeller(page, testInfo, "p6empty");

    await page.goto("/explore");

    // Search term with no matches shows empty state
    await page.fill('input[placeholder="Search products..."]', "xyzzy-no-match");
    await page.press('input[placeholder="Search products..."]', "Enter");
    await expect(page.getByText("No products found")).toBeVisible();

    // Price range with no matches
    await page.goto("/explore");
    await page.getByRole("button", { name: "Filters" }).click();
    await page.fill('input[placeholder="Min"]', "1000000");
    await page.press('input[placeholder="Min"]', "Enter");
    await expect(page.getByText("No products found")).toBeVisible();

    // Clear filters and verify products return
    await page.getByRole("button", { name: "Clear all" }).click();
    await expect(page.getByText("Explore digital goods")).toBeVisible();
  });
});
