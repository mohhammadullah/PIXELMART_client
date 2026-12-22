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
  test("navbar exposes only Overview, Explore, Categories and AI Assistant", async ({ page }) => {
    await page.goto("/");
    const nav = page.locator('header nav[aria-label="Primary"]');
    await expect(nav).toBeVisible();
    for (const label of ["Overview", "Explore", "Categories", "AI Assistant"]) {
      await expect(nav.getByRole("link", { name: label })).toHaveCount(1);
    }
    // Design system and Repository are removed from the navbar (they stay in the footer).
    await expect(nav.getByRole("link", { name: /Design system|Repository/ })).toHaveCount(0);
  });

  test("active route is marked with aria-current=page", async ({ page }) => {
    await page.goto("/assistant");
    const active = page.locator('header nav[aria-label="Primary"] a[aria-current="page"]');
    await expect(active).toHaveCount(1);
    await expect(active).toHaveText("AI Assistant");
  });

  test("mobile menu toggles, navigates and closes on link click", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await page.getByRole("button", { name: /navigation menu/ }).click();
    const mobileNav = page.locator('nav[aria-label="Mobile"]');
    await expect(mobileNav).toBeVisible();
    await expect(mobileNav.getByRole("link", { name: "Explore" })).toBeVisible();
    await expect(page.getByRole("button", { name: /navigation menu/ })).toHaveAttribute("aria-expanded", "true");
    await mobileNav.getByRole("link", { name: "Explore" }).click();
    await page.waitForURL("/explore");
    await expect(mobileNav).toBeHidden();
  });
});

test.describe("Account menu", () => {
  test("account menu toggles and closes on outside click", async ({ page }) => {
    await signIn(page, ADMIN_EMAIL, ADMIN_PASSWORD);
    await page.locator('button[aria-label="Account menu"]').click();
    const menu = page.locator('div[role="menu"]');
    await expect(menu).toBeVisible();
    await expect(menu.getByRole("menuitem", { name: "Account" })).toBeVisible();
    await page.mouse.click(10, 400);
    await expect(menu).toBeHidden();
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
    await page.getByRole("button", { name: "Your recommendations" }).click();
    await expect(
      page.getByText("Personalized recommendations are available for buyer accounts. Sign in with a buyer account to see them."),
    ).toBeVisible();
  });
});
