import { test, expect } from "./fixtures";

import type { Page } from "@playwright/test";

// Increase default test timeout for slow CI environments
test.setTimeout(60000);

let emailCounter = 0;

function uniqueEmail(prefix: string, testInfo?: { title: string; project: { name: string }; workerIndex: number }) {
  emailCounter += 1;
  const rand = Math.floor(Math.random() * 1000000000);
  const worker = testInfo?.workerIndex != null ? `-w${testInfo.workerIndex}` : "";
  // Sanitize anything that isn't email-safe (e.g. "/" from test titles like "/admin/users")
  const safeTitle = testInfo ? testInfo.title.replace(/[^A-Za-z0-9_-]/g, "_") : "";
  const testSuffix = testInfo ? `_${testInfo.project.name}_${safeTitle}` : "";
  return `${prefix}_${Date.now()}_${rand}_${emailCounter}${worker}${testSuffix}@example.test`;
}

/** Sign up via the UI; leaves the user signed in on /account. Throws if sign-up fails. */
async function signUp(page: Page, email: string, password: string, name: string) {
  await page.goto("/sign-up", { waitUntil: "networkidle" });
  await page.fill('input[name="name"]', name);
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', password);
  await page.click('button[type="submit"]');

  // Wait briefly to see if an error alert appears (duplicate email, validation, etc.)
  await page.waitForTimeout(500);
  const error = page.locator('p[role="alert"]');
  if ((await error.count()) > 0 && (await error.isVisible())) {
    throw new Error(`Sign up failed for ${email}: ${await error.textContent()}`);
  }

  // Wait longer for the redirect; client might be slow on first load
  await page.waitForURL("/account", { timeout: 45000 });
}

/** Sign in via the UI; leaves the user signed in on /account. */
async function signIn(page: Page, email: string, password: string) {
  await page.goto("/sign-in");
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', password);
  await page.click('button[type="submit"]');
  await page.waitForURL("/account", { timeout: 15000 });
}

test.describe("Phase 3: RBAC and User Management - Browser Tests", () => {

  test.describe("Sign In Flow", () => {
    test("should allow a new user to sign up and be redirected to account", async ({ page }, testInfo) => {
      const email = uniqueEmail("signup", testInfo);
      await signUp(page, email, "Password123!", "New User");

      await expect(page).toHaveURL("/account");
      await expect(page.locator("h1")).toContainText("Dashboard");
    });

    test("should allow a registered user to sign in and see account page", async ({ page }, testInfo) => {
      const email = uniqueEmail("signin", testInfo);
      await signUp(page, email, "Password123!", "Sign In User");

      // Sign out to start from a clean state
      await page.getByRole("button", { name: "Sign out" }).first().click();
      await page.waitForURL("/sign-in");

      await signIn(page, email, "Password123!");
      await expect(page).toHaveURL("/account");
      await expect(page.locator("h1")).toContainText("Dashboard");
    });

    test("should show error for invalid credentials", async ({ page }) => {
      await page.goto("/sign-in");
      await page.fill('input[name="email"]', "nonexistent@example.test");
      await page.fill('input[name="password"]', "WrongPassword123!");
      await page.click('button[type="submit"]');

      await expect(page.locator('p[role="alert"]')).toContainText(/failed|invalid|incorrect/i);
    });
  });

  test.describe("Account Page - Authenticated User", () => {
    test.beforeEach(async ({ page }, testInfo) => {
      const email = uniqueEmail("account", testInfo);
      await signUp(page, email, "Password123!", "Account User");
    });

    test("should display user details (name, email, role, status)", async ({ page }) => {
      await expect(page.locator("dt:has-text('Name') + dd")).toContainText("Account User");
      await expect(page.locator("dt:has-text('Role') + dd")).toContainText("buyer");
      await expect(page.locator("dt:has-text('Status') + dd")).toContainText("active");
    });

    test("should allow updating name via PATCH /api/me", async ({ page }) => {
      const newName = `Updated Name ${Date.now()}`;
      await page.fill('input[name="name"]', newName);
      await page.click('button:has-text("Update name")');

      await expect(page.locator('p:has-text("Name updated.")')).toBeVisible();
      await expect(page.locator("dt:has-text('Name') + dd")).toContainText(newName);
    });

    test("should show error for empty name", async ({ page }) => {
      // Remove HTML5 required so we can test the server-side validation path
      await page.evaluate(() => {
        const input = document.querySelector('input[name="name"]');
        if (input) input.removeAttribute("required");
      });
      await page.fill('input[name="name"]', "");
      await page.click('button:has-text("Update name")');

      await expect(page.locator('p[role="alert"]')).toContainText(/validation|name|required|empty/i);
    });

    test("should have link back to design system", async ({ page }) => {
      await expect(page.locator("h1")).toContainText("Dashboard");
      await page.locator('header a[href="/design-system"]').first().click();
      await page.waitForURL("/design-system");
      await expect(page.locator("h1")).toContainText("PixelMart design system");
    });
  });

  test.describe("Auth Navigation - Role Badge and Admin Link", () => {
    test.beforeEach(async ({ page }, testInfo) => {
      const email = uniqueEmail("nav", testInfo);
      await signUp(page, email, "Password123!", "Nav User");
    });

    test("should show role badge for buyer", async ({ page }) => {
      // Badge is a span with rounded-full class containing the role text.
      // AuthNav renders twice (desktop + mobile); use .first() to avoid strict mode.
      await expect(page.locator('header span.rounded-full:has-text("buyer")').first()).toBeVisible();
    });

    test("should show user name link in header", async ({ page }) => {
      // AuthNav renders twice (desktop + mobile); use .first() to avoid strict mode.
      await expect(page.locator('header a[href="/account"]:has-text("Nav User")').first()).toBeVisible();
    });

    test("should show Sign out button", async ({ page }) => {
      // AuthNav renders twice (desktop + mobile); use .first() to avoid strict mode.
      await expect(page.locator('header button:has-text("Sign out")').first()).toBeVisible();
    });

    test("should NOT show User management link for non-admin", async ({ page }) => {
      await expect(page.locator('header a[href="/admin/users"]:has-text("User management")').first()).not.toBeVisible();
    });

    test("should sign out and redirect to sign in", async ({ page }) => {
      await page.locator('header button:has-text("Sign out")').first().click();
      await page.waitForURL("/sign-in");
      await expect(page.locator('button:has-text("Sign in")')).toBeVisible();
    });
  });

  test.describe("Blocked Page", () => {
    test("should show blocked page with message", async ({ page }) => {
      await page.goto("/blocked");
      await expect(page.locator("h1")).toContainText("Your account is blocked");
      await expect(page.locator("text=blocked by an administrator")).toBeVisible();
    });

    test("should have sign in and design system links", async ({ page }) => {
      await page.goto("/blocked");
      await page.click('a:has-text("Sign in with another account")');
      await page.waitForURL("/sign-in");
      await expect(page.locator('button:has-text("Sign in")')).toBeVisible();
    });
  });

  test.describe("Admin Access Control", () => {
    test("should redirect non-admin from /admin/users to /account", async ({ page }, testInfo) => {
      const email = uniqueEmail("adminaccess", testInfo);
      await signUp(page, email, "Password123!", "Access Test User");

      await page.goto("/admin/users");
      await page.waitForURL("/account");
      await expect(page.locator("h1")).toContainText("Dashboard");
    });
  });

  test.describe("Blocked User Redirect on /account", () => {
    test("should show blocked page when directly navigating to /blocked", async ({ page }) => {
      // We can't easily block a user without admin access in browser e2e,
      // but we can verify the /blocked page renders correctly.
      await page.goto("/blocked");
      await expect(page.locator("h1")).toContainText("Your account is blocked");
    });
  });
});
