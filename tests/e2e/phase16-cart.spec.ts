import { expect, test } from "@playwright/test";

const product = {
  id: "prod-1",
  sellerId: "seller-1",
  title: "Pixel UI Kit",
  slug: "pixel-ui-kit",
  summary: "A clean UI kit",
  description: "Details",
  whatsIncluded: ["Figma file"],
  priceCents: 2500,
  currency: "usd",
  status: "approved",
  tags: ["ui"],
  ratingAvg: 0,
  ratingCount: 0,
  salesCount: 0,
  publishedAt: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  category: { id: "cat-1", name: "UI Kits", slug: "ui-kits" },
  seller: { id: "seller-1", name: "Seller", storeName: "Seller Store" },
  fileInfo: { originalName: "kit.zip", mimeType: "application/zip", sizeBytes: 1024 },
  previewUrl: null,
};

test("guest cart route redirects to sign-in with next", async ({ page }) => {
  await page.goto("/cart");
  await page.waitForURL(/\/sign-in/, { timeout: 15000 });
  // Assert the semantic contract (sign-in URL carrying the /cart return path)
  // rather than a specific percent-encoding: "?next=/cart" and "?next=%2Fcart"
  // decode identically via URLSearchParams, and the app builds raw paths.
  const url = new URL(page.url());
  expect(url.pathname).toBe("/sign-in");
  expect(url.searchParams.get("next")).toBe("/cart");
});

test("cart page shows empty state and explore link for signed-in buyer (mocked)", async ({ page }) => {
  // The client session layer (src/lib/session.ts) issues a short-lived JWT via
  // /api/auth/session-token; the app never calls /api/auth/get-session or
  // /api/me during the cart flow, so mock the endpoint actually used.
  await page.route("**/api/auth/session-token", async (route) => {
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ token: "e2e-mock-token", user: { id: "buyer-1", name: "Buyer", email: "buyer@example.com", role: "buyer", status: "active" } }) });
  });
  await page.addInitScript(() => {
    window.localStorage.setItem("pixelmart.cart.v1.buyer-1", JSON.stringify([]));
  });
  await page.goto("/cart");
  await expect(page.getByRole("heading", { name: "Your cart is empty" })).toBeVisible();
  // The buyer workspace sidebar and the empty-state card both expose an
  // "Explore products" link; assert both so the locator stays unambiguous.
  const exploreLinks = page.getByRole("link", { name: "Explore products" });
  await expect(exploreLinks).toHaveCount(2);
  await expect(exploreLinks.first()).toBeVisible();
  await expect(exploreLinks.last()).toBeVisible();
});
