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
  await expect(page).toHaveURL(/\/sign-in\?next=%2Fcart/);
});

test("cart page shows empty state and explore link for signed-in buyer (mocked)", async ({ page }) => {
  await page.route("**/api/auth/get-session", async (route) => {
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ session: { id: "s1", userId: "buyer-1" }, user: { id: "buyer-1", name: "Buyer", email: "buyer@example.com", role: "buyer", status: "active" } }) });
  });
  await page.route("**/api/me", async (route) => {
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ user: { id: "buyer-1", name: "Buyer", email: "buyer@example.com", role: "buyer", status: "active" } }) });
  });
  await page.addInitScript(() => {
    window.localStorage.setItem("pixelmart.cart.v1.buyer-1", JSON.stringify([]));
  });
  await page.goto("/cart");
  await expect(page.getByRole("heading", { name: "Your cart is empty" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Explore products" })).toBeVisible();
});
