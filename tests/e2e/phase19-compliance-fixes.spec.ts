import { expect, test } from "@playwright/test";

test.describe("Phase 19: UX, compliance, and discovery fixes", () => {
  test("home hero search navigates to Explore with a working keyword", async ({ page }) => {
    await page.goto("/");
    const search = page.getByRole("search").getByRole("searchbox", {
      name: "Search the marketplace",
    });
    await expect(search).toBeVisible();
    await search.fill("UI");
    await page.getByRole("search").getByRole("button", { name: "Search" }).click();
    await page.waitForURL(/\/explore\?q=UI/);
    await expect(page.getByRole("searchbox", { name: "Search products" })).toHaveValue("UI");
    await expect(page.locator("main").getByText(/products? found|Showing/i).first()).toBeVisible();
  });

  test("home customer reviews section only shows genuine approved reviews", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Feedback from verified purchases" })).toBeVisible();
    await expect(
      page.getByText(/Reviews appear here once verified buyers share feedback/i),
    ).toBeVisible();
  });

  test("site menu and footer expose core navigation and support links", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("link", { name: "Register", exact: true })).toBeVisible();

    const menuButton = page.getByRole("button", { name: "Open site navigation" });
    await expect(menuButton).toBeVisible();
    await menuButton.click();
    const menu = page.locator('nav[aria-label="Site menu"]');
    await expect(menu).toBeVisible();
    for (const label of ["Home", "Explore Products", "Become a Seller", "About", "Contact"]) {
      await expect(menu.getByRole("link", { name: label, exact: true })).toBeVisible();
    }
    await page.getByRole("button", { name: "Close site navigation" }).click();
    await expect(menu).toHaveCount(0);

    await expect(page.locator("footer").getByRole("link", { name: "Contact support" })).toBeVisible();
    await expect(page.locator("footer").getByRole("link", { name: "About" })).toBeVisible();
    await expect(page.locator("footer").getByRole("link", { name: "Contact", exact: true })).toBeVisible();
  });

  test("Explore exposes rating, file-type filters and best-selling sort", async ({ page }) => {
    await page.goto("/explore");
    await expect(page.getByRole("combobox", { name: "Sort by" }).locator('option[value="best-selling"]')).toHaveCount(1);

    const filtersButton = page.getByRole("button", { name: "Filters", exact: true });
    await filtersButton.click();
    await expect(page.locator("#filters-panel")).toBeVisible();
    await expect(page.locator("#rating-filter")).toBeVisible();
    await expect(page.locator("#file-type-filter")).toBeVisible();
    await expect(page.locator("#rating-filter").locator('option[value="4"]')).toHaveCount(1);
    await expect(page.locator("#file-type-filter").locator('option[value="zip"]')).toHaveCount(1);

    // Selecting a filter must issue a real API request with the query params.
    const responsePromise = page.waitForResponse((res) =>
      res.url().includes("/api/products?") && res.url().includes("fileType=zip"),
    );
    await page.locator("#file-type-filter").selectOption("zip");
    const response = await responsePromise;
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(Array.isArray(body.products)).toBe(true);
    expect(typeof body.totalPages).toBe("number");
  });

  test("new informational and error routes render branded content", async ({ page }) => {
    const checks = [
      { path: "/about", heading: "A marketplace built for independent digital work" },
      { path: "/contact", heading: "Get help with your PixelMart account" },
      { path: "/payment-failed", heading: "Payment did not complete" },
      { path: "/unauthorized", heading: "You are not authorized" },
    ];
    for (const { path, heading } of checks) {
      await page.goto(path);
      await expect(page.getByRole("heading", { name: heading })).toBeVisible();
      await expect(page.locator("footer")).toBeVisible();
    }
  });

  test("unknown route renders branded 404 page", async ({ page }) => {
    const response = await page.goto("/this-page-does-not-exist-pixelmart");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "We could not find that page" })).toBeVisible();
  });

  test("sign-up enforces password strength and valid profile photo URL", async ({ page }) => {
    await page.goto("/sign-up");
    await expect(page.getByLabel("Profile photo URL (optional)")).toBeVisible();

    await page.fill('input[name="name"]', "Validation Check");
    await page.fill('input[name="email"]', "phase19-validation@example.test");
    await page.fill('input[name="password"]', "weakpassword");
    await page.getByRole("button", { name: /create account/i }).click();
    const formError = page.locator('form p[role="alert"]');
    await expect(formError).toContainText(/one uppercase and one lowercase letter/i);

    await page.fill('input[name="password"]', "StrongPass123");
    await page.fill('input[name="image"]', "ftp://example.com/avatar.png");
    await page.getByRole("button", { name: /create account/i }).click();
    await expect(formError).toContainText(/valid direct image link/i);
  });
});
