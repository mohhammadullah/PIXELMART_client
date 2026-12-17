import { test as base, type Page } from "@playwright/test";

type TestFixtures = {
  signInPage: Page;
  accountPage: Page;
  adminUsersPage: Page;
  blockedPage: Page;
};

export const test = base.extend<TestFixtures>({
  signInPage: async ({ page }, use) => {
    await page.goto("/sign-in");
    await page.waitForLoadState("networkidle");
    // eslint-disable-next-line react-hooks/rules-of-hooks
    await use(page);
  },

  accountPage: async ({ page }, use) => {
    await page.goto("/account");
    await page.waitForLoadState("networkidle");
    // eslint-disable-next-line react-hooks/rules-of-hooks
    await use(page);
  },

  adminUsersPage: async ({ page }, use) => {
    await page.goto("/admin/users");
    await page.waitForLoadState("networkidle");
    // eslint-disable-next-line react-hooks/rules-of-hooks
    await use(page);
  },

  blockedPage: async ({ page }, use) => {
    await page.goto("/blocked");
    await page.waitForLoadState("networkidle");
    // eslint-disable-next-line react-hooks/rules-of-hooks
    await use(page);
  },
});

export { expect } from "@playwright/test";