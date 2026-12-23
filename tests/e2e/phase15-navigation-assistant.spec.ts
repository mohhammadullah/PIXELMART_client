import { expect, test } from "./fixtures";
import type { Page } from "@playwright/test";

test.setTimeout(240000);

const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL ?? "admin@pixelmart.test";
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? "AdminPass123!";

async function signIn(page: Page, email: string, password: string) {
  await page.goto("/sign-in");
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', password);
  await page.click('button[type="submit"]');
  await page.waitForURL("/account", { timeout: 20000 });
}

test.describe("Global navigation", () => {
  test("top navbar is minimal: logo, search, and no role/admin links", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator('header a[aria-label="PixelMart home"]')).toBeVisible();
    await expect(page.locator('header a[aria-label="Search products"]')).toBeVisible();
    // Role/admin nav links are not in the top navbar.
    await expect(page.locator('header').getByRole('link', { name: 'Applications', exact: true })).toHaveCount(0);
    await expect(page.locator('header').getByRole('link', { name: 'Products', exact: true })).toHaveCount(0);
    await expect(page.locator('header').getByRole('link', { name: 'User Management', exact: true })).toHaveCount(0);
    await expect(page.locator('header').getByRole('link', { name: 'Analytics', exact: true })).toHaveCount(0);
    await expect(page.locator('header').getByRole('button', { name: 'Sign out', exact: true })).toHaveCount(0);
    // Global text nav is not rendered in the top navbar.
    await expect(page.locator('header nav[aria-label="Primary"]')).toHaveCount(0);
  });

  test("mobile layout keeps navbar usable without horizontal overflow", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await expect(page.locator('header a[aria-label="PixelMart home"]')).toBeVisible();
    await expect(page.locator('header a[aria-label="Search products"]')).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(2);
  });
});

test.describe("Account avatar", () => {
  test("avatar navigates to the logged-in user's profile page", async ({ page }) => {
    await signIn(page, ADMIN_EMAIL, ADMIN_PASSWORD);
    const avatar = page.locator('header a[aria-label*="profile"]').first();
    await expect(avatar).toBeVisible();
    await avatar.click();
    await page.waitForURL("/account");
    await expect(page.locator("h1")).toContainText(/Welcome back|Account details/);
  });
});

test.describe("AI Assistant", () => {
  test("/assistant renders heading, input and suggested questions", async ({ page }) => {
    await page.goto("/assistant");
    await expect(page.getByRole("heading", { name: "AI Assistant", exact: true })).toBeVisible();
    for (const question of ["Trending products", "Browse categories", "Your recommendations", "Explore products"]) {
      await expect(page.getByRole("button", { name: question })).toBeVisible();
    }
  });

  test("suggested question 'Browse categories' resolves live categories", async ({ page }) => {
    await page.goto("/assistant");
    await page.getByRole("button", { name: "Browse categories" }).click();
    await expect(page.getByText("Here are the live marketplace categories:")).toBeVisible({ timeout: 15000 });
    await expect(
      page.locator("section[aria-label='AI Assistant'] a[href^='/categories/']"),
    ).not.toHaveCount(0);
  });

  test("unknown question shows guidance text", async ({ page }) => {
    await page.goto("/assistant");
    await page.fill('#ai-assistant-input', "What is the meaning of life?");
    await page.getByRole("button", { name: "Ask" }).click();
    await expect(
      page.getByText("I can look up trending products, browse categories, your personalized recommendations, or explore products."),
    ).toBeVisible();
  });

  test("'Your recommendations' shows buyer guidance for a non-buyer", async ({ page }) => {
    await page.goto("/assistant");
    await signIn(page, ADMIN_EMAIL, ADMIN_PASSWORD);
    await page.goto("/assistant");
    await page.getByRole("button", { name: "Your recommendations" }).click();
    await expect(
      page.getByText("Personalized recommendations are available for buyer accounts. Sign in with a buyer account to see them."),
    ).toBeVisible({ timeout: 15000 });
  });
});
