import { expect, test } from "./fixtures";
import type { Page, TestInfo } from "@playwright/test";

test.setTimeout(240000);

const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL ?? "admin@pixelmart.test";
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? "AdminPass123!";

const DEMO_PRODUCT_SLUG = "phase10-demo-product";
const DEMO_CATEGORY_ID = "64b7f0c2a1b2c3d4e5f60100";
const DEMO_SELLER_ID = "64b7f0c2a1b2c3d4e5f60200";

function fixtureProduct(input: {
  id: string;
  title: string;
  slug: string;
  priceCents: number;
  tags?: string[];
}) {
  return {
    id: input.id,
    title: input.title,
    slug: input.slug,
    summary: "Test fixture summary for Phase 10 recommendation UI checks.",
    description: "Test fixture description used only inside mocked browser route tests.",
    whatsIncluded: ["Fixture source file"],
    category: { id: DEMO_CATEGORY_ID, name: "UI Kits", slug: "ui-kits" },
    tags: input.tags ?? ["dashboard", "ui-kit"],
    priceCents: input.priceCents,
    currency: "usd" as const,
    seller: { id: DEMO_SELLER_ID, name: "Fixture Maker", storeName: "Fixture Studio" },
    status: "approved" as const,
    fileInfo: { mimeType: "application/zip", sizeBytes: 2048000 },
    hasPreviewImage: false,
    previewUrl: null,
    ratingAvg: 4.8,
    ratingCount: 12,
    salesCount: 25,
    publishedAt: "2026-01-10T10:00:00.000Z",
    createdAt: "2026-01-10T10:00:00.000Z",
    updatedAt: "2026-01-11T10:00:00.000Z",
  };
}

const FIXTURE_PRODUCT = fixtureProduct({
  id: "64b7f0c2a1b2c3d4e5f60001",
  title: "Modular Dashboard Kit",
  slug: "modular-dashboard-kit",
  priceCents: 3400,
});

const FIXTURE_SIMILAR = fixtureProduct({
  id: "64b7f0c2a1b2c3d4e5f60002",
  title: "Analytics UI Library",
  slug: "analytics-ui-library",
  priceCents: 2900,
  tags: ["dashboard", "analytics"],
});

const FIXTURE_RELATED = fixtureProduct({
  id: "64b7f0c2a1b2c3d4e5f60003",
  title: "Editorial Landing Template",
  slug: "editorial-landing-template",
  priceCents: 1900,
  tags: ["landing", "template"],
});

const FIXTURE_CATEGORY = {
  id: DEMO_CATEGORY_ID,
  name: "UI Kits",
  slug: "ui-kits",
  description: "Component libraries and interface kits for web and mobile.",
  productCount: 1,
};

const EMPTY_RECOMMENDATION_PAYLOAD = {
  items: [],
  personalized: false,
  strategy: "popular",
  generatedAt: "2026-01-12T10:00:00.000Z",
};

let counter = 0;

/** Manually released gate so tests can deterministically observe loading states. */
function createGate(): { promise: Promise<void>; release: () => void } {
  let releaseFn: (() => void) | undefined;
  const promise = new Promise<void>((resolve) => {
    releaseFn = resolve;
  });
  return {
    promise,
    release: () => {
      releaseFn?.();
    },
  };
}

function uniqueEmail(prefix: string, testInfo: TestInfo) {
  counter += 1;
  const rand = Math.floor(Math.random() * 1_000_000);
  const safe = testInfo.title.replace(/[^A-Za-z0-9_-]/g, "_").slice(0, 20);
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
  await page.locator('header button:has-text("Sign out")').first().click();
  await expect(page.locator('header a[href="/sign-in"]').first()).toBeVisible({
    timeout: 15000,
  });
}

/** Sign out, then verify horizontal overflow stays contained at mobile, tablet and desktop widths. */
async function expectNoHorizontalOverflow(page: Page) {
  for (const width of [360, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect
      .poll(
        async () =>
          page.evaluate(
            () => document.documentElement.scrollWidth <= window.innerWidth,
          ),
        { timeout: 5000 },
      )
      .toBe(true);
  }
  await page.setViewportSize({ width: 1280, height: 900 });
}

const sellerEmailByPage = new WeakMap<Page, string>();

async function promoteToApprovedSeller(page: Page, testInfo: TestInfo, prefix: string) {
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
  sellerEmailByPage.set(page, email);
  return { email, businessName };
}

async function createApprovedProduct(
  page: Page,
  title: string,
  options: { priceUsd: string; tags: string; summary: string; description: string },
) {
  const sellerEmail = sellerEmailByPage.get(page);
  if (!sellerEmail) {
    throw new Error("promoteToApprovedSeller must run before createApprovedProduct");
  }
  await signIn(page, sellerEmail, "Password123!");

  await page.goto("/seller/products/new");
  await page.waitForURL("/seller/products/new");
  await page.fill("#title", title);
  await page.fill("#priceUsd", options.priceUsd);
  await page.selectOption("#categoryId", { label: "UI Kits" });
  await page.fill("#tags", options.tags);
  await page.fill("#summary", options.summary);
  await page.fill("#description", options.description);
  await page.fill("#whatsIncluded", "Starter component files\nUsage guide PDF");

  await page.setInputFiles("#assetFile", {
    name: "phase10-kit.zip",
    mimeType: "application/zip",
    buffer: Buffer.from("PK\x03\x04phase10-kit-archive"),
  });
  await expect(page.locator('p[role="status"]')).toContainText("phase10-kit.zip");

  await page.getByRole("button", { name: "Submit for review" }).click();
  await page.waitForURL("/seller", { timeout: 30000 });
  await expect(page.locator("tr", { hasText: title }).first()).toContainText("Pending review");

  await signOut(page);
  await signIn(page, ADMIN_EMAIL, ADMIN_PASSWORD);
  await page.goto("/admin/products");
  await expect(page.locator("h1")).toContainText("Product moderation");

  const modRow = page.locator("tr", { hasText: title }).first();
  await expect(modRow).toBeVisible();
  await modRow.getByRole("button", { name: "Review" }).click();
  await page.fill('textarea[name="reason"]', "Approved for Phase 10 end-to-end verification.");
  await page.getByRole("button", { name: "Approve" }).click();
  await expect(page.locator('p[role="status"]')).toContainText("Product approved and published");

  await signOut(page);
}

test.describe("Phase 10: AI-powered recommendations (client)", () => {
  test("homepage shows truthful visitor recommendations, live trending, and real categories", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.locator("h1")).toContainText("Digital craft deserves a better shelf");

    const forYou = page.getByRole("region", { name: "Recommended for you" });
    await expect(forYou).toBeVisible();
    await expect(forYou.getByText("Sign in for personalized picks")).toBeVisible();
    await expect(forYou.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/sign-in");
    await expect(forYou.getByRole("link", { name: "Create buyer account" })).toHaveAttribute(
      "href",
      "/sign-up",
    );
    await expect(forYou.getByText("Personalized", { exact: true })).toHaveCount(0);
    await expect(forYou.getByRole("link", { name: /Modular Dashboard Kit/ })).toHaveCount(0);

    // Trending is public and catalog-wide; it never claims personalization.
    const trending = page.getByRole("region", { name: "Trending now" });
    await expect(trending).toBeVisible();
    await expect(trending).not.toHaveAttribute("aria-busy", "true", { timeout: 15000 });
    await expect(trending.getByRole("alert")).toHaveCount(0);
    await expect(trending.getByText(/Never personalized/)).toBeVisible();

    // Category discovery reads the live category taxonomy from the API.
    const categories = page.getByRole("region", { name: "Browse by category" });
    await expect(categories).toBeVisible();
    await expect(categories.getByRole("link", { name: /UI Kits/ }).first()).toBeVisible({
      timeout: 15000,
    });
    await expect(categories.getByRole("link", { name: /Templates/ }).first()).toHaveAttribute(
      "href",
      "/categories/templates",
    );
    await expect(categories.getByRole("alert")).toHaveCount(0);

    await expectNoHorizontalOverflow(page);
  });

  test("homepage recommendation sections handle loading, malformed fallback, retry, empty, and success", async ({
    page,
  }) => {
    let trendingMode: "malformed" | "empty" | "success" = "malformed";
    let holdTrending = true;
    const firstTrendingGate = createGate();

    await page.route("**/api/recommendations/trending*", async (route) => {
      if (holdTrending) await firstTrendingGate.promise;
      if (trendingMode === "malformed") {
        await route.fulfill({
          status: 200,
          json: { items: "not-an-array", personalized: false, strategy: "popular", generatedAt: "2026-01-12T10:00:00.000Z" },
        });
        return;
      }
      if (trendingMode === "empty") {
        await route.fulfill({ status: 200, json: EMPTY_RECOMMENDATION_PAYLOAD });
        return;
      }
      await route.fulfill({
        status: 200,
        json: {
          items: [
            {
              product: FIXTURE_PRODUCT,
              reason: { code: "popular-sales", text: "Popular: 25 sales" },
            },
          ],
          personalized: false,
          strategy: "popular",
          generatedAt: "2026-01-12T10:00:00.000Z",
        },
      });
    });

    await page.goto("/", { waitUntil: "domcontentloaded" });
    const trending = page.getByRole("region", { name: "Trending now" });
    await expect(trending).toHaveAttribute("aria-busy", "true");
    await expect(trending.getByRole("status")).toContainText("Loading Trending now");

    holdTrending = false;
    firstTrendingGate.release();
    const alert = trending.getByRole("alert");
    await expect(alert).toContainText("Received an unexpected recommendation response");
    await expect(alert.getByRole("button", { name: "Retry" })).toBeVisible();

    // A recommendation failure never blocks category discovery on the same page.
    const categories = page.getByRole("region", { name: "Browse by category" });
    await expect(categories.getByRole("link", { name: /UI Kits/ }).first()).toBeVisible({
      timeout: 15000,
    });

    trendingMode = "empty";
    await alert.getByRole("button", { name: "Retry" }).click();
    await expect(trending.getByRole("alert")).toHaveCount(0);
    await expect(trending).not.toHaveAttribute("aria-busy", "true");
    await expect(trending.getByRole("heading", { name: "No trending products yet" })).toBeVisible();
    await expect(trending.getByRole("link", { name: "Explore the catalog" })).toHaveAttribute(
      "href",
      "/explore",
    );

    trendingMode = "success";
    await page.goto("/");
    const loadedTrending = page.getByRole("region", { name: "Trending now" });
    await expect(loadedTrending.getByRole("link", { name: "Modular Dashboard Kit" }).first()).toBeVisible({
      timeout: 15000,
    });
    await expect(loadedTrending.getByText("Popular: 25 sales")).toBeVisible();
    await expect(loadedTrending.getByText("Catalog-wide", { exact: true })).toBeVisible();
    await expect(loadedTrending.getByRole("alert")).toHaveCount(0);
  });

  test("buyer dashboard keeps stats usable while recommendations error, retry empty, and then show mocked personalization", async ({
    page,
  }, testInfo) => {
    let forYouMode: "error" | "empty" | "success" = "error";

    await page.route("**/api/recommendations/for-you*", async (route) => {
      if (forYouMode === "error") {
        await route.fulfill({ status: 503, json: { error: "Recommendations unavailable" } });
        return;
      }
      if (forYouMode === "empty") {
        await route.fulfill({ status: 200, json: EMPTY_RECOMMENDATION_PAYLOAD });
        return;
      }
      await route.fulfill({
        status: 200,
        json: {
          items: [
            {
              product: FIXTURE_SIMILAR,
              reason: { code: "wishlist-category", text: "Matches items in your wishlist in UI Kits" },
            },
          ],
          personalized: true,
          strategy: "personalized",
          signalCategories: [{ slug: "ui-kits", name: "UI Kits" }],
          generatedAt: "2026-01-12T10:00:00.000Z",
        },
      });
    });

    const email = uniqueEmail("p10dash", testInfo);
    await signUp(page, email, "P10 Dashboard Buyer");
    await expect(page.locator("h1")).toContainText("Dashboard");

    const forYou = page.getByRole("region", { name: "Recommended for you" });
    await expect(forYou.getByRole("alert")).toContainText(
      "Recommendations are temporarily unavailable. Please try again.",
    );

    // Existing dashboard stats stay functional when recommendations fail.
    await expect(page.getByText("Wishlist items")).toBeVisible({ timeout: 15000 });
    await expect(page.getByText("Purchases", { exact: true })).toBeVisible();
    await expect(page.getByText("Reviews written")).toBeVisible();

    forYouMode = "empty";
    await forYou.getByRole("button", { name: "Retry" }).click();
    await expect(forYou.getByRole("alert")).toHaveCount(0);
    await expect(forYou.getByText("Popular picks", { exact: true })).toBeVisible();
    await expect(forYou.getByText("No category or tag signals")).toBeVisible();
    await expect(forYou.getByRole("heading", { name: "No recommendations yet" })).toBeVisible();
    await expect(forYou.getByText("Personalized", { exact: true })).toHaveCount(0);

    forYouMode = "success";
    await page.reload();
    await expect(page.locator("h1")).toContainText("Dashboard");
    const reloaded = page.getByRole("region", { name: "Recommended for you" });
    await expect(reloaded.getByText("Personalized", { exact: true })).toBeVisible({
      timeout: 15000,
    });
    await expect(reloaded.getByText("Your recent categories", { exact: true })).toBeVisible();
    await expect(reloaded.getByRole("link", { name: "Recent category: UI Kits" })).toHaveAttribute(
      "href",
      "/categories/ui-kits",
    );
    await expect(reloaded.getByRole("link", { name: "Analytics UI Library" }).first()).toBeVisible();
    await expect(reloaded.locator("article", { hasText: "Analytics UI Library" })).toContainText(
      "Matches items in your wishlist in UI Kits",
    );
    await expect(reloaded.getByText("Popular picks", { exact: true })).toHaveCount(0);

    await expectNoHorizontalOverflow(page);
  });

  test("product detail renders similar and same-category related recommendations with loading, error, and retry", async ({
    page,
  }) => {
    let similarMode: "empty" | "error" | "success" = "empty";
    let holdSimilar = true;
    const firstSimilarGate = createGate();

    await page.route("**/api/products/phase10-demo-product", async (route) => {
      await route.fulfill({ status: 200, json: { product: FIXTURE_PRODUCT } });
    });
    await page.route("**/api/buyer/wishlist/check/*", async (route) => {
      await route.fulfill({ status: 200, json: { inWishlist: false, productId: FIXTURE_PRODUCT.id } });
    });
    await page.route("**/api/recommendations/products/*/similar*", async (route) => {
      if (holdSimilar) await firstSimilarGate.promise;
      if (similarMode === "empty") {
        await route.fulfill({
          status: 200,
          json: {
            productId: FIXTURE_PRODUCT.id,
            items: [],
            related: [],
            personalized: false,
            strategy: "similarity",
            generatedAt: "2026-01-12T10:00:00.000Z",
          },
        });
        return;
      }
      if (similarMode === "error") {
        await route.fulfill({ status: 503, json: { error: "Similarity temporarily unavailable" } });
        return;
      }
      await route.fulfill({
        status: 200,
        json: {
          productId: FIXTURE_PRODUCT.id,
          items: [
            {
              product: FIXTURE_SIMILAR,
              reason: {
                code: "same-category-and-tags",
                text: "Same category (UI Kits) · 2 shared tags",
              },
            },
          ],
          related: [
            {
              product: FIXTURE_RELATED,
              reason: { code: "related-category", text: "More in UI Kits" },
            },
          ],
          personalized: false,
          strategy: "similarity",
          generatedAt: "2026-01-12T10:00:00.000Z",
        },
      });
    });

    await page.goto(`/products/${DEMO_PRODUCT_SLUG}`, { waitUntil: "domcontentloaded" });
    await expect(page.locator("h1")).toContainText("Modular Dashboard Kit");
    await expect(page.getByText("$34.00")).toBeVisible();
    await expect(page.getByText("Fixture Studio")).toBeVisible();

    const similar = page.getByRole("region", { name: "Similar products" });
    await expect(similar).toHaveAttribute("aria-busy", "true");
    await expect(similar.getByRole("status")).toContainText("Loading Similar products");

    holdSimilar = false;
    firstSimilarGate.release();
    await expect(similar.getByRole("heading", { name: "No similar products yet" })).toBeVisible();
    await expect(similar.getByRole("link", { name: "Explore the catalog" })).toHaveAttribute(
      "href",
      "/explore",
    );
    await expect(page.getByRole("region", { name: /More in/ })).toHaveCount(0);

    // Recommendation API failure leaves the product detail itself intact.
    similarMode = "error";
    await page.goto(`/products/${DEMO_PRODUCT_SLUG}`);
    const errored = page.getByRole("region", { name: "Similar products" });
    await expect(errored.getByRole("alert")).toContainText(
      "Recommendations are temporarily unavailable. Please try again.",
    );
    await expect(page.locator("h1")).toContainText("Modular Dashboard Kit");
    await expect(page.getByText("$34.00")).toBeVisible();
    await expect(page.getByText("Fixture Studio")).toBeVisible();

    similarMode = "success";
    await errored.getByRole("button", { name: "Retry" }).click();
    const loadedSimilar = page.getByRole("region", { name: "Similar products" });
    await expect(loadedSimilar.getByRole("alert")).toHaveCount(0);
    await expect(loadedSimilar.getByRole("link", { name: "Analytics UI Library" }).first()).toBeVisible();
    const similarArticle = loadedSimilar.locator("article", { hasText: "Analytics UI Library" });
    await expect(similarArticle).toContainText("Same category (UI Kits) · 2 shared tags");
    await expect(similarArticle).toContainText("$29.00");

    const related = page.getByRole("region", { name: "More in UI Kits" });
    await expect(related).toBeVisible();
    await expect(related.getByRole("heading", { name: "More in UI Kits" })).toBeVisible();
    await expect(related.getByText("Related approved products in the same category")).toBeVisible();
    await expect(related.getByRole("link", { name: "Editorial Landing Template" }).first()).toBeVisible();
    const relatedArticle = related.locator("article", { hasText: "Editorial Landing Template" });
    await expect(relatedArticle).toContainText("More in UI Kits");
    await expect(relatedArticle).toContainText("$19.00");

    await expectNoHorizontalOverflow(page);
  });

  test("category page shows recommended category picks with retry fallback", async ({ page }) => {
    let categoryMode: "error" | "success" = "error";

    await page.route(/\/api\/categories$/, async (route) => {
      await route.fulfill({ status: 200, json: { categories: [FIXTURE_CATEGORY] } });
    });
    await page.route(/\/api\/categories\/ui-kits\?/, async (route) => {
      await route.fulfill({
        status: 200,
        json: {
          category: FIXTURE_CATEGORY,
          products: [FIXTURE_PRODUCT],
          total: 1,
          page: 1,
          limit: 12,
        },
      });
    });
    await page.route("**/api/buyer/wishlist/check/*", async (route) => {
      await route.fulfill({ status: 200, json: { inWishlist: false, productId: FIXTURE_PRODUCT.id } });
    });
    await page.route(/\/api\/recommendations\/categories\/ui-kits\?/, async (route) => {
      if (categoryMode === "error") {
        await route.fulfill({ status: 500, json: { error: "Category recommendations unavailable" } });
        return;
      }
      await route.fulfill({
        status: 200,
        json: {
          items: [
            {
              product: FIXTURE_SIMILAR,
              reason: { code: "category-pick", text: "In UI Kits" },
            },
          ],
          personalized: false,
          strategy: "category",
          generatedAt: "2026-01-12T10:00:00.000Z",
        },
      });
    });

    await page.goto("/categories/ui-kits");
    await expect(page.locator("h1")).toContainText("UI Kits");
    const region = page.getByRole("region", { name: "Recommended in UI Kits" });
    await expect(region.getByRole("alert")).toContainText(
      "Recommendations are temporarily unavailable. Please try again.",
    );

    categoryMode = "success";
    await region.getByRole("button", { name: "Retry" }).click();
    await expect(region.getByRole("alert")).toHaveCount(0);
    await expect(region.getByRole("link", { name: "Analytics UI Library" }).first()).toBeVisible();
    await expect(region.locator("article", { hasText: "Analytics UI Library" })).toContainText(
      "In UI Kits",
    );
    await expect(region.getByText("Category picks", { exact: true })).toBeVisible();
  });

  test("real wishlist signals unlock buyer dashboard personalization, similar products, and recent categories", async ({
    page,
  }, testInfo) => {
    const stamp = `${Date.now().toString(36)}${Math.floor(Math.random() * 4096).toString(36)}`;
    const uniqueTag = `p10tag${stamp}`;
    const titleA = `P10 Kit Alpha ${stamp}`;
    const titleB = `P10 Kit Beta ${stamp}`;
    const sharedSummary = `Modular component library for product teams ${stamp}.`;
    const sharedDescription =
      `A modular component library with responsive primitives, accessible tokens, and layout patterns for product teams verifying recommendation flows ${stamp}.`;

    await promoteToApprovedSeller(page, testInfo, "p10flow");
    await createApprovedProduct(page, titleA, {
      priceUsd: "24.00",
      tags: `${uniqueTag}, design-system`,
      summary: sharedSummary,
      description: sharedDescription,
    });
    await createApprovedProduct(page, titleB, {
      priceUsd: "26.00",
      tags: `${uniqueTag}, design-system`,
      summary: sharedSummary,
      description: sharedDescription,
    });

    // A brand-new buyer has no purchase/wishlist signals: cold start must be truthful.
    const buyerEmail = uniqueEmail("p10buyer", testInfo);
    await signUp(page, buyerEmail, "P10 Buyer");
    await expect(page).toHaveURL("/account");
    await expect(page.locator("h1")).toContainText("Dashboard");

    const coldStart = page.getByRole("region", { name: "Recommended for you" });
    await expect(coldStart.getByText("Popular picks", { exact: true })).toBeVisible({
      timeout: 15000,
    });
    await expect(coldStart.getByText("No category or tag signals")).toBeVisible();
    await expect(coldStart.getByText("Personalized", { exact: true })).toHaveCount(0);
    await expect(coldStart.getByRole("link", { name: "Build your wishlist" })).toHaveAttribute(
      "href",
      "/account/wishlist",
    );

    // Open product A through catalog search and verify real similar products.
    await page.goto("/explore");
    await page.fill('input[placeholder="Search products..."]', titleA);
    await page.press('input[placeholder="Search products..."]', "Enter");
    const alphaLink = page.getByRole("link", { name: titleA }).first();
    await expect(alphaLink).toBeVisible({ timeout: 15000 });
    await alphaLink.click();
    await page.waitForURL(/\/products\//);
    await expect(page.locator("h1")).toContainText(titleA);

    const similar = page.getByRole("region", { name: "Similar products" });
    await expect(similar.getByRole("link", { name: titleB }).first()).toBeVisible({
      timeout: 15000,
    });
    const betaSimilar = similar.locator("article", { hasText: titleB });
    await expect(betaSimilar).toContainText("Same category (UI Kits)");
    await expect(betaSimilar).toContainText("shared tags");
    await expect(similar.getByRole("alert")).toHaveCount(0);

    // Add product A to the buyer's real wishlist through the UI.
    const addButton = page.getByRole("button", { name: `Add ${titleA} to wishlist` });
    await expect(addButton).toBeEnabled({ timeout: 15000 });
    await addButton.click();
    await expect(
      page.getByRole("button", { name: `Remove ${titleA} from wishlist` }),
    ).toHaveAttribute("aria-pressed", "true");

    // Dashboard now reflects real wishlist-derived personalization and recent categories.
    await page.goto("/account");
    await expect(page.locator("h1")).toContainText("Dashboard");
    const personalized = page.getByRole("region", { name: "Recommended for you" });
    await expect(personalized.getByText("Personalized", { exact: true })).toBeVisible({
      timeout: 15000,
    });
    await expect(personalized.getByText("Your recent categories", { exact: true })).toBeVisible();
    await expect(personalized.getByRole("link", { name: "Recent category: UI Kits" })).toHaveAttribute(
      "href",
      "/categories/ui-kits",
    );
    const betaRecommended = personalized.locator("article", { hasText: titleB });
    await expect(betaRecommended).toHaveCount(1);
    await expect(betaRecommended).toContainText("Matches items in your wishlist in UI Kits");
    await expect(personalized.getByRole("link", { name: titleA })).toHaveCount(0);
    await expect(personalized.getByText("Popular picks", { exact: true })).toHaveCount(0);

    await expectNoHorizontalOverflow(page);
    await expect(page.locator("h1")).toContainText("Dashboard");
  });
});
