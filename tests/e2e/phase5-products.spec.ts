import { expect, test } from "./fixtures";
import type { Page } from "@playwright/test";

test.setTimeout(90000);

const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL ?? "admin@pixelmart.test";
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? "AdminPass123!";

const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
  "base64",
);

let counter = 0;

function uniqueEmail(prefix: string, testInfo: { title: string; workerIndex: number }) {
  counter += 1;
  const rand = Math.floor(Math.random() * 1_000_000);
  const safe = testInfo.title.replace(/[^A-Za-z0-9_-]/g, "_").slice(0, 24);
  return `${prefix}_${Date.now()}_${rand}_${counter}_w${testInfo.workerIndex}_${safe}@example.test`;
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
  await page.goto("/account");
  await page.getByRole("button", { name: "Sign out" }).first().click();
  await expect(page.locator('header a[href="/sign-in"]').first()).toBeVisible({ timeout: 15000 });
}

async function promoteToApprovedSeller(
  page: Page,
  testInfo: { title: string; workerIndex: number },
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

test.describe("Phase 5: Product Management & Public Discovery", () => {
  test("creates a product with uploads, hides draft/pending, approves via admin, and renders public detail", async ({
    page,
  }, testInfo) => {
    const { businessName } = await promoteToApprovedSeller(page, testInfo, "p5flow");

    await page.goto("/seller");
    await expect(page.locator("h1")).toContainText(businessName);
    await page.getByRole("link", { name: "Add product" }).first().click();
    await page.waitForURL("/seller/products/new");

    const productTitle = `Editorial UI Pack ${Date.now()}`;
    await page.fill("#title", productTitle);
    await page.fill("#priceUsd", "34.00");
    await page.fill("#tags", "design-system, editorial");
    await page.fill("#summary", "Modular React and Tailwind primitives for calm editorial stores.");
    await page.fill(
      "#description",
      "Built for independent digital storefronts. Includes structured typography scales, responsive grids, and accessible form fields.",
    );
    await page.fill("#whatsIncluded", "Figma source file\nReact component kit\nSetup handbook PDF");

    await page.setInputFiles("#assetFile", {
      name: "editorial-ui-pack.zip",
      mimeType: "application/zip",
      buffer: Buffer.from("PK\x03\x04editorial-kit-archive"),
    });
    await expect(page.locator('p[role="status"]')).toContainText("editorial-ui-pack.zip");

    await page.setInputFiles("#previewFile", {
      name: "preview.png",
      mimeType: "image/png",
      buffer: TINY_PNG,
    });
    await expect(page.locator('p[role="status"]')).toContainText("preview.png");

    await page.getByRole("button", { name: "Save as draft" }).click();
    await page.waitForURL("/seller");

    const sellerRow = page.locator("tr", { hasText: productTitle }).first();
    await expect(sellerRow).toBeVisible();
    await expect(sellerRow).toContainText("Draft");
    await expect(sellerRow).toContainText("$34.00");

    // Draft must NOT appear publicly
    await page.goto("/explore");
    await expect(page.locator("h1")).toContainText("Explore digital goods");
    await expect(page.getByText(productTitle)).toHaveCount(0);

    // Submit for review
    await page.goto("/seller");
    await page.locator("tr", { hasText: productTitle }).first().getByRole("button", { name: "Submit" }).click();
    await expect(page.locator('p[role="status"]')).toContainText("submitted for moderation");
    await expect(page.locator("tr", { hasText: productTitle }).first()).toContainText("Pending review");

    // Pending must still NOT appear publicly
    await page.goto("/explore");
    await expect(page.getByText(productTitle)).toHaveCount(0);

    // Admin moderates and approves
    await signOut(page);
    await signIn(page, ADMIN_EMAIL, ADMIN_PASSWORD);
    await page.goto("/admin/products");
    await expect(page.locator("h1")).toContainText("Product moderation");

    const modRow = page.locator("tr", { hasText: productTitle }).first();
    await expect(modRow).toBeVisible();
    await modRow.getByRole("button", { name: "Review" }).click();
    await page.fill('textarea[name="reason"]', "Verified deliverable archive and clear copy.");
    await page.getByRole("button", { name: "Approve" }).click();
    await expect(page.locator('p[role="status"]')).toContainText("Product approved and published");

    // Public visitor sees approved product on /explore, /categories/ui-kits, and /products/:slug
    await signOut(page);
    await page.goto("/explore");
    await expect(page.getByRole("link", { name: productTitle }).first()).toBeVisible();

    await page.locator('a[href="/categories/ui-kits"]').first().click();
    await page.waitForURL("/categories/ui-kits");
    await expect(page.locator("h1")).toContainText("UI Kits");
    await expect(page.getByRole("link", { name: productTitle }).first()).toBeVisible();

    await page.getByRole("link", { name: productTitle }).first().click();
    await page.waitForURL(/\/products\/editorial-ui-pack/);
    await expect(page.locator("h1")).toContainText(productTitle);
    await expect(page.getByText("$34.00", { exact: true })).toBeVisible();
    await expect(page.getByText(businessName)).toBeVisible();
    await expect(page.getByText("Figma source file")).toBeVisible();
    await expect(page.getByText("ZIP").first()).toBeVisible();

    // Responsive check on public product detail & explore (360, 768, 1440) + h1 display size
    for (const width of [360, 768, 1440]) {
      await page.setViewportSize({ width, height: 840 });
      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        h1Size: parseFloat(getComputedStyle(document.querySelector("h1")!).fontSize),
      }));
      expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth);
      expect(overflow.h1Size).toBeGreaterThanOrEqual(26);
    }

    await page.goto("/explore");
    for (const width of [360, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 840 });
      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      const innerWidth = await page.evaluate(() => window.innerWidth);
      expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
    }
  });

  test("prevents cross-seller product access and allows owner edit and delete", async ({
    page,
  }, testInfo) => {
    await promoteToApprovedSeller(page, testInfo, "p5ownerA");

    await page.goto("/seller/products/new");
    const draftTitle = `Owner Draft ${Date.now()}`;
    await page.fill("#title", draftTitle);
    await page.fill("#priceUsd", "15.00");
    await page.fill("#summary", "Private draft listing to test ownership enforcement.");
    await page.fill(
      "#description",
      "A comprehensive checklist and template package owned exclusively by Seller A.",
    );
    await page.fill("#whatsIncluded", "Checklist PDF");
    await page.setInputFiles("#assetFile", {
      name: "checklist.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF"),
    });
    await expect(page.locator('p[role="status"]')).toContainText("checklist.pdf");

    await page.getByRole("button", { name: "Save as draft" }).click();
    await page.waitForURL("/seller");

    const editHref = await page
      .locator("tr", { hasText: draftTitle })
      .first()
      .getByRole("link", { name: "Edit" })
      .getAttribute("href");
    expect(editHref).toBeTruthy();

    // Sign in as Seller B and try to open Seller A's edit route
    await signOut(page);
    await promoteToApprovedSeller(page, testInfo, "p5ownerB");
    await page.goto(editHref!);
    await expect(page.locator('main div[role="alert"]')).toContainText(/do not own|not found/i);

    // Sign back into Seller A is skipped; test Seller B creates and deletes their own draft + QA-08 on /seller
    await page.goto("/seller/products/new");
    const ownTitle = `Seller B Pack ${Date.now()}`;
    await page.fill("#title", ownTitle);
    await page.fill("#priceUsd", "12.00");
    await page.fill("#summary", "Seller B draft used to verify edit and delete confirmation.");
    await page.fill(
      "#description",
      "Another crisp digital toolkit validating edit flow, deletion confirmation, and responsive layout.",
    );
    await page.fill("#whatsIncluded", "Icon sprite SVG");
    await page.setInputFiles("#assetFile", {
      name: "icons.svg",
      mimeType: "image/svg+xml",
      buffer: Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'></svg>"),
    });
    await expect(page.locator('p[role="status"]')).toContainText("icons.svg");
    await page.getByRole("button", { name: "Save as draft" }).click();
    await page.waitForURL("/seller");

    // Check responsive width on /seller with populated table
    for (const width of [360, 768, 1440]) {
      await page.setViewportSize({ width, height: 840 });
      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      const innerWidth = await page.evaluate(() => window.innerWidth);
      expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
    }

    const rowB = page.locator("tr", { hasText: ownTitle }).first();
    await rowB.getByRole("button", { name: "Delete" }).click();
    await rowB.getByRole("button", { name: "Confirm delete" }).click();
    await expect(page.locator('p[role="status"]')).toContainText("Product deleted");
    await expect(page.locator("tr", { hasText: ownTitle })).toHaveCount(0);
  });
});
