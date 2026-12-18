import { test, expect } from "./fixtures";

import type { Page } from "@playwright/test";

// Increase default test timeout for slow CI environments
test.setTimeout(90000);

// Must match the credentials seeded by PIXELMART_server/scripts/e2e-bootstrap.ts
const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL ?? "admin@pixelmart.test";
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? "AdminPass123!";

let emailCounter = 0;

function uniqueEmail(prefix: string, testInfo?: { title: string; project: { name: string }; workerIndex: number }) {
  emailCounter += 1;
  const rand = Math.floor(Math.random() * 1000000000);
  const worker = testInfo?.workerIndex != null ? `-w${testInfo.workerIndex}` : "";
  const safeTitle = testInfo ? testInfo.title.replace(/[^A-Za-z0-9_-]/g, "_") : "";
  const testSuffix = testInfo ? `_${testInfo.project.name}_${safeTitle}` : "";
  return `${prefix}_${Date.now()}_${rand}${emailCounter}${worker}${testSuffix}@example.test`;
}

/** Sign up via the UI; leaves the user signed in on /account. Throws if sign-up fails. */
async function signUp(page: Page, email: string, password: string, name: string) {
  await page.goto("/sign-up", { waitUntil: "networkidle" });
  await page.fill('input[name="name"]', name);
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', password);
  await page.click('button[type="submit"]');

  await page.waitForTimeout(500);
  const error = page.locator('p[role="alert"]');
  if ((await error.count()) > 0 && (await error.isVisible())) {
    throw new Error(`Sign up failed for ${email}: ${await error.textContent()}`);
  }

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

async function signOut(page: Page) {
  await page.locator('header button:has-text("Sign out")').first().click();
  await page.waitForURL("/sign-in");
}

/** Sign up a buyer and submit a seller application; returns the business name used. */
async function signUpAndApply(page: Page, testInfo: Parameters<typeof uniqueEmail>[1], label: string) {
  const email = uniqueEmail(label, testInfo);
  await signUp(page, email, "Password123!", `${label} User`);

  await page.goto("/seller/apply");
  await expect(page.locator("h1")).toContainText("Become a seller");

  const businessName = `${label} ${Date.now()}`;
  await page.fill("#businessName", businessName);
  await page.fill(
    "#businessDescription",
    `E2E test store for ${label}: digital goods described for the phase 4 suite.`,
  );
  await page.click('button[type="submit"]');
  await expect(page.locator("h1")).toContainText("Your application is under review");
  await expect(page.locator("span:has-text('Pending review')").first()).toBeVisible();

  return { email, businessName };
}

test.describe("Phase 4: Seller Application & Workspace - Browser Tests", () => {

  test.describe("Become a Seller Flow", () => {
    test("should show a Become a seller nav link for buyers and open the form", async ({ page }, testInfo) => {
      const email = uniqueEmail("navlink", testInfo);
      await signUp(page, email, "Password123!", "Nav Buyer");

      const link = page.locator('header a[href="/seller/apply"]:has-text("Become a seller")').first();
      await expect(link).toBeVisible();
      await link.click();

      await page.waitForURL("/seller/apply");
      await expect(page.locator("h1")).toContainText("Become a seller");
      await expect(page.locator("#businessName")).toBeVisible();
      await expect(page.locator("#businessDescription")).toBeVisible();
    });

    test("should submit an application and show the pending status view", async ({ page }, testInfo) => {
      const { businessName } = await signUpAndApply(page, testInfo, "applyflow");

      // Status view: business name, submitted date, edit action.
      await expect(page.locator("h3").first()).toContainText(businessName);
      await expect(page.getByRole("button", { name: "Edit application" })).toBeVisible();
      await expect(page.getByRole("button", { name: "Apply again" })).toHaveCount(0);
    });

    test("should allow editing a pending application", async ({ page }, testInfo) => {
      const { businessName } = await signUpAndApply(page, testInfo, "editflow");

      await page.getByRole("button", { name: "Edit application" }).click();
      await expect(page.locator("h3").first()).toContainText("Edit your application");

      const editedName = `${businessName} Edited`;
      await page.fill("#businessName", editedName);
      await page.getByRole("button", { name: "Save changes" }).click();

      await expect(page.locator('p:has-text("Changes saved.")')).toBeVisible();
      await expect(page.locator("h3").first()).toContainText(editedName);
      await expect(page.getByRole("button", { name: "Edit application" })).toBeVisible();
    });

    test("should redirect buyers from /seller to the application page", async ({ page }, testInfo) => {
      const email = uniqueEmail("redirect", testInfo);
      await signUp(page, email, "Password123!", "Redirect Buyer");

      await page.goto("/seller");
      await page.waitForURL("/seller/apply");
      await expect(page.locator("h1")).toContainText("Become a seller");
    });
  });

  test.describe("Admin Application Review Queue", () => {
    test("should redirect non-admins from /admin/applications to /account", async ({ page }, testInfo) => {
      const email = uniqueEmail("queueaccess", testInfo);
      await signUp(page, email, "Password123!", "Queue Access User");

      await page.goto("/admin/applications");
      await page.waitForURL("/account");
      await expect(page.locator("h1")).toContainText("Account details");
    });

    test("should list an application with applicant identity and approve it inline", async ({ page }, testInfo) => {
      const { email, businessName } = await signUpAndApply(page, testInfo, "approveflow");
      await signOut(page);

      await signIn(page, ADMIN_EMAIL, ADMIN_PASSWORD);
      const queueLink = page.locator('header a[href="/admin/applications"]:has-text("Applications")').first();
      await expect(queueLink).toBeVisible();
      await queueLink.click();

      await page.waitForURL("/admin/applications");
      await expect(page.locator("h1")).toContainText("Seller applications");

      const row = page.locator("tbody tr").filter({ hasText: businessName }).first();
      await expect(row).toBeVisible();
      await expect(row).toContainText(email);

      await row.getByRole("button", { name: "Review" }).click();
      const detail = page.locator("tbody tr").filter({ has: page.locator('td[colspan="5"]') }).first();
      await expect(detail).toContainText("What they want to sell");
      await detail.locator("textarea").fill("Approved by the phase 4 e2e suite.");
      await detail.getByRole("button", { name: "Approve" }).click();

      await expect(page.locator('p:has-text("Application approved.")')).toBeVisible();
      await expect(row).toContainText("approved");
    });

    test("should require a reason before rejecting, then reject with one", async ({ page }, testInfo) => {
      const { email, businessName } = await signUpAndApply(page, testInfo, "rejectflow");
      await signOut(page);

      await signIn(page, ADMIN_EMAIL, ADMIN_PASSWORD);
      await page.goto("/admin/applications");

      const row = page.locator("tbody tr").filter({ hasText: businessName }).first();
      await expect(row).toBeVisible();
      await row.getByRole("button", { name: "Review" }).click();

      const detail = page.locator("tbody tr").filter({ has: page.locator('td[colspan="5"]') }).first();
      // Reject with no reason must be blocked client-side with a clear message.
      await detail.getByRole("button", { name: "Reject" }).click();
      await expect(page.locator('p[role="alert"]')).toContainText(/reason/i);

      await detail.locator("textarea").fill("Not enough detail about the products.");
      await detail.getByRole("button", { name: "Reject" }).click();

      await expect(page.locator('p:has-text("Application rejected.")')).toBeVisible();
      await expect(row).toContainText("rejected");

      // The applicant sees the decision and the reviewer's note.
      await signOut(page);
      await signIn(page, email, "Password123!");
      await page.goto("/seller/apply");
      await expect(page.locator("h1")).toContainText("Application not approved");
      await expect(page.locator('p:has-text("Reviewer note:")')).toContainText("Not enough detail");
      await expect(page.getByRole("button", { name: "Apply again" })).toBeVisible();
    });

    test("should let a rejected applicant re-apply and return to pending", async ({ page }, testInfo) => {
      const { email, businessName } = await signUpAndApply(page, testInfo, "reapplyflow");
      await signOut(page);

      // Admin rejects the first application.
      await signIn(page, ADMIN_EMAIL, ADMIN_PASSWORD);
      await page.goto("/admin/applications");
      const row = page.locator("tbody tr").filter({ hasText: businessName }).first();
      await expect(row).toBeVisible();
      await row.getByRole("button", { name: "Review" }).click();
      const detail = page.locator("tbody tr").filter({ has: page.locator('td[colspan="5"]') }).first();
      await detail.locator("textarea").fill("Rejected by the phase 4 e2e suite.");
      await detail.getByRole("button", { name: "Reject" }).click();
      await expect(page.locator('p:has-text("Application rejected.")')).toBeVisible();
      await signOut(page);

      // The rejected applicant applies again with new details and lands back
      // in the pending status view — decisions are final, re-application is
      // the approved path after a rejection.
      await signIn(page, email, "Password123!");
      await page.goto("/seller/apply");
      await page.getByRole("button", { name: "Apply again" }).click();
      await expect(page.locator("h3").first()).toContainText("Application details");

      const secondName = `${businessName} Reapplied`;
      await page.fill("#businessName", secondName);
      await page.fill(
        "#businessDescription",
        "Re-applied after rejection with a clearer description of the digital goods.",
      );
      await page.click('button[type="submit"]');

      await expect(page.locator("h1")).toContainText("Your application is under review");
      await expect(page.locator("h3").first()).toContainText(secondName);
      await expect(page.locator("span:has-text('Pending review')").first()).toBeVisible();
      await expect(page.getByRole("button", { name: "Edit application" })).toBeVisible();
    });

    test("should filter the queue by status", async ({ page }, testInfo) => {
      const { businessName } = await signUpAndApply(page, testInfo, "filterflow");
      await signOut(page);

      await signIn(page, ADMIN_EMAIL, ADMIN_PASSWORD);
      await page.goto("/admin/applications");

      // The fresh application is pending: it shows under the Pending filter…
      await page.getByLabel("Status").selectOption("pending");
      await expect(page.locator("tbody tr").filter({ hasText: businessName }).first()).toBeVisible();

      // …and disappears under Approved (it has not been decided yet).
      await page.getByLabel("Status").selectOption("approved");
      await expect(page.locator("tbody tr").filter({ hasText: businessName })).toHaveCount(0);
    });
  });

  test.describe("Seller Workspace", () => {
    test("should open the workspace for an approved seller with honest empty states", async ({ page }, testInfo) => {
      const { email, businessName } = await signUpAndApply(page, testInfo, "workspaceflow");
      await signOut(page);

      await signIn(page, ADMIN_EMAIL, ADMIN_PASSWORD);
      await page.goto("/admin/applications");
      const row = page.locator("tbody tr").filter({ hasText: businessName }).first();
      await row.getByRole("button", { name: "Review" }).click();
      const detail = page.locator("tbody tr").filter({ has: page.locator('td[colspan="5"]') }).first();
      await detail.locator("textarea").fill("Approved for workspace e2e.");
      await detail.getByRole("button", { name: "Approve" }).click();
      await expect(page.locator('p:has-text("Application approved.")')).toBeVisible();
      await signOut(page);

      // Fresh sign-in picks up the elevated seller role.
      await signIn(page, email, "Password123!");
      const workspaceLink = page.locator('header a[href="/seller"]:has-text("Seller workspace")').first();
      await expect(workspaceLink).toBeVisible();
      await workspaceLink.click();

      await page.waitForURL("/seller");
      await expect(page.locator("h1")).toContainText(businessName);
      // Honest empty states — no placeholder metrics or fake listings.
      await expect(page.locator('p:has-text("No products yet")')).toBeVisible();
      await expect(page.locator('p:has-text("No earnings yet")')).toBeVisible();
      await expect(page.locator("dt:has-text('Role') + dd")).toContainText("seller");
    });

    test("should show the approved application status to the seller on /seller/apply", async ({ page }, testInfo) => {
      const { email, businessName } = await signUpAndApply(page, testInfo, "approvedstatus");
      await signOut(page);

      await signIn(page, ADMIN_EMAIL, ADMIN_PASSWORD);
      await page.goto("/admin/applications");
      const row = page.locator("tbody tr").filter({ hasText: businessName }).first();
      await row.getByRole("button", { name: "Review" }).click();
      const detail = page.locator("tbody tr").filter({ has: page.locator('td[colspan="5"]') }).first();
      await detail.getByRole("button", { name: "Approve" }).click();
      await expect(page.locator('p:has-text("Application approved.")')).toBeVisible();
      await signOut(page);

      await signIn(page, email, "Password123!");
      await page.goto("/seller/apply");
      // Seller role lands on the "already a seller" view with a workspace link.
      await expect(page.locator("h1")).toContainText("You're already a seller");
      await expect(page.locator('a[href="/seller"]:has-text("Open seller workspace")')).toBeVisible();
    });
  });

  test.describe("Responsive layout (QA-08: no overflow at 360/768/1440)", () => {
    const WIDTHS = [360, 768, 1440];

    /** Assert the document does not scroll horizontally at the current viewport. */
    async function expectNoHorizontalOverflow(page: Page, label: string) {
      const m = await page.evaluate(() => ({
        scrollW: document.documentElement.scrollWidth,
        innerW: window.innerWidth,
      }));
      expect(
        m.scrollW,
        `${label}: document scrollWidth ${m.scrollW} exceeds viewport ${m.innerW}px`,
      ).toBeLessThanOrEqual(m.innerW);
    }

    /** Resize through the QA-08 widths, asserting no overflow at each, then restore desktop. */
    async function checkWidths(page: Page, label: string) {
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 900 });
        await expectNoHorizontalOverflow(page, `${label}@${width}`);
      }
      await page.setViewportSize({ width: 1280, height: 900 });
    }

    test("phase 4 screens stay within the viewport at every width", async ({ page }, testInfo) => {
      test.setTimeout(150000);

      // Buyer: application form, then the pending status view after submitting.
      const email = uniqueEmail("responsive", testInfo);
      const businessName = `Responsive ${Date.now()}`;
      await signUp(page, email, "Password123!", "Responsive Buyer");

      await page.goto("/seller/apply");
      await expect(page.locator("#businessName")).toBeVisible();
      await checkWidths(page, "apply form");

      // The collapsed mobile menu must not push the page wider when opened.
      await page.setViewportSize({ width: 360, height: 900 });
      await page.locator('summary[aria-label="Open navigation menu"]').click();
      await expect(page.locator('nav[aria-label="Mobile"]')).toBeVisible();
      await expectNoHorizontalOverflow(page, "apply form@360 with menu open");
      await page.locator('summary[aria-label="Open navigation menu"]').click();
      await page.setViewportSize({ width: 1280, height: 900 });

      await page.fill("#businessName", businessName);
      await page.fill("#businessDescription", "Responsive suite store: real overflow checks across widths.");
      await page.click('button[type="submit"]');
      await expect(page.locator("h1")).toContainText("Your application is under review");
      await checkWidths(page, "pending view");

      // Admin: the review queue, with a row expanded.
      await signOut(page);
      await signIn(page, ADMIN_EMAIL, ADMIN_PASSWORD);
      await page.goto("/admin/applications");
      const row = page.locator("tbody tr").filter({ hasText: businessName }).first();
      await expect(row).toBeVisible();
      await checkWidths(page, "queue");

      await row.getByRole("button", { name: "Review" }).click();
      const detail = page.locator("tbody tr").filter({ has: page.locator('td[colspan="5"]') }).first();
      await expect(detail).toBeVisible();
      await checkWidths(page, "queue with review open");

      // Seller: the workspace.
      await detail.getByRole("button", { name: "Approve" }).click();
      await expect(page.locator('p:has-text("Application approved.")')).toBeVisible();
      await signOut(page);

      await signIn(page, email, "Password123!");
      await page.goto("/seller");
      await expect(page.locator("h1")).toContainText(businessName);
      await checkWidths(page, "workspace");
    });
  });
});
