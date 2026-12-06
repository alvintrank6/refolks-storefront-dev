import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("refolks-member-dismissed", String(Date.now()));
    localStorage.setItem("refolks-event-dismissed", String(Date.now()));
  });
});

test("feedback product photos, prices and Coming soon state work across layouts", async ({
  page,
}) => {
  for (const width of [360, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/vi/shop");
    await expect(page.locator(".rf-shop-grid .rf-product-card")).toHaveCount(7);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow, `shop at ${width}px`).toBeLessThanOrEqual(1);
  }

  const productPrices: Record<string, string> = {
    "the-herald": "3.290.000₫",
    "the-curator": "3.490.000₫",
    "the-vanguard": "3.590.000₫",
    "the-navigator": "3.390.000₫",
    "the-resilient": "3.490.000₫",
    "the-weaver": "3.090.000₫",
    "the-sower": "2.890.000₫",
    "the-trailblazer": "1.090.000₫",
    "the-guardian": "1.290.000₫",
    "the-pathfinder": "890.000₫",
    "the-envoy": "790.000₫",
  };
  await page.goto("/vi/accessories");
  await expect(page.locator(".rf-shop-grid .rf-product-card")).toHaveCount(5);
  await expect(page.locator(".rf-shop-grid .rf-card-bottom strong")).toHaveText(
    ["1.090.000₫", "1.290.000₫", "890.000₫", "790.000₫", "Coming soon"],
  );
  await expect(
    page.locator(".rf-shop-grid .rf-card-bottom button:disabled"),
  ).toHaveCount(5);
  const brokenImages = await page
    .locator(".rf-shop-grid .rf-card-main")
    .evaluateAll((images) =>
      images.filter((image) => (image as HTMLImageElement).naturalWidth === 0)
        .length,
    );
  expect(brokenImages).toBe(0);

  for (const [id, price] of Object.entries(productPrices)) {
    await page.goto(`/vi/products/${id}`);
    await expect(page.locator(".rf-price")).toHaveText(price);
  }

  await page.goto("/vi/products/the-storyteller");
  await expect(page.locator(".rf-price")).toHaveText("Coming soon");
  await expect(page.locator(".rf-pdp-buy .rf-button")).toBeDisabled();
});

test("all product galleries switch photos on desktop and mobile in every store language", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const pageErrors: string[] = [];
  const brokenImages: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("response", (response) => {
    if (response.url().includes("/images/") && response.status() >= 400) {
      brokenImages.push(`${response.status()} ${response.url()}`);
    }
  });
  const products = {
    "the-herald": 2,
    "the-curator": 5,
    "the-vanguard": 6,
    "the-navigator": 4,
    "the-weaver": 5,
    "the-sower": 5,
    "the-trailblazer": 5,
    "the-guardian": 5,
    "the-pathfinder": 5,
    "the-envoy": 5,
    "the-storyteller": 2,
  };
  const locales = ["vi", "en", "ja", "zh-CN", "ko"];

  for (const width of [1440, 375]) {
    await page.setViewportSize({ width, height: 900 });
    for (const locale of locales) {
      for (const [id, imageCount] of Object.entries(products)) {
        await page.goto(`/${locale}/products/${id}`);
        const gallery = page.locator(".rf-gallery");
        const thumbnails = gallery.locator(".rf-thumbs button");
        await expect(thumbnails).toHaveCount(imageCount);
        const mainImage = gallery.locator(".rf-main-image img");
        await expect(mainImage).toBeVisible();
        await expect(mainImage).toHaveJSProperty("complete", true);
        await expect(mainImage).not.toHaveJSProperty("naturalWidth", 0);

        const secondPhoto = await thumbnails.nth(1).locator("img").getAttribute("src");
        await thumbnails.nth(1).click();
        await expect(mainImage).toHaveAttribute("src", secondPhoto!);
      }
    }
  }
  expect(pageErrors).toEqual([]);
  expect(brokenImages).toEqual([]);
});

test("collection is the entry page and navigation stays localized and ordered", async ({
  page,
}) => {
  test.setTimeout(90_000);
  const menuLabels: Record<string, string[]> = {
    vi: ["Bộ sưu tập", "Nữ", "Nam", "Cộng đồng", "Về chúng tôi", "Phụ kiện & Quà tặng"],
    en: ["Collections", "Women", "Men", "Community", "About", "Accessories & Gifts"],
    ko: ["컬렉션", "여성", "남성", "커뮤니티", "소개", "액세서리 및 선물"],
    ja: ["コレクション", "女性", "メンズ", "コミュニティ", "私たちについて", "アクセサリー＆ギフト"],
    "zh-CN": ["系列", "女性", "男士", "社区", "关于", "配饰及礼品"],
  };
  await page.route("https://refolks.space/**", (route) =>
    route.fulfill({ status: 200, contentType: "text/html", body: "Refolks Space" }),
  );

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page).toHaveURL(/\/en\/collections\/heritage-in-motion$/);
  await expect(page.locator(".rf-shop-intro h1")).toHaveText("Heritage in Motion");
  await expect(page.locator(".rf-hero")).toHaveCount(0);
  const collectionImage = page.locator(".rf-collection-visual img");
  await expect(collectionImage).toBeVisible();
  await expect(collectionImage).toHaveAttribute(
    "src",
    "/images/refolks/collection-display-warm-sun.png",
  );
  const imageDisplay = await collectionImage.evaluate((node) => {
    const image = node as HTMLImageElement;
    return {
      width: image.naturalWidth,
      height: image.naturalHeight,
      objectFit: getComputedStyle(image).objectFit,
    };
  });
  expect(imageDisplay).toEqual({ width: 1671, height: 941, objectFit: "contain" });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/vi");
  await expect(page).toHaveURL(/\/vi\/collections\/heritage-in-motion$/);
  await expect(page.locator(".rf-hero")).toHaveCount(0);
  await expect(page.locator(".rf-shop-toolbar")).toBeVisible();
  const mobileImageDisplay = await page
    .locator(".rf-collection-visual img")
    .evaluate((node) => {
      const image = node as HTMLImageElement;
      return {
        width: image.naturalWidth,
        height: image.naturalHeight,
        objectFit: getComputedStyle(image).objectFit,
      };
    });
  expect(mobileImageDisplay).toEqual({
    width: 1671,
    height: 941,
    objectFit: "contain",
  });

  for (const [locale, labels] of Object.entries(menuLabels)) {
    await page.goto(`/${locale}`);
    await expect(page).toHaveURL(new RegExp(`/${locale}/collections/heritage-in-motion$`));
    await expect(page.locator(".rf-hero")).toHaveCount(0);
    const desktopLabels = await page
      .locator(".rf-desktop-nav > button")
      .allTextContents();
    expect(desktopLabels.map((label) => label.trim())).toEqual(labels);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/${locale}`);
    await page.locator(".rf-mobile-menu").click();
    const mobileLabels = await page
      .locator(".rf-mobile-links > *")
      .evaluateAll((nodes) =>
        nodes.map(
          (node) =>
            node.querySelector("summary")?.textContent?.trim() ??
            node.textContent?.trim() ??
            "",
        ),
      );
    expect(mobileLabels).toEqual(labels);
  }

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/en/collections/heritage-in-motion");
  await page.locator(".rf-desktop-nav > button").first().hover();
  const collectionMenu = page.locator(".rf-mega");
  await expect(collectionMenu).toContainText("The Herald");
  await expect(collectionMenu).toContainText("The Curator");
  await expect(collectionMenu).toContainText("The Vanguard");
  await expect(collectionMenu).toContainText("The Navigator");
  await expect(collectionMenu).toContainText("View collection");

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/en/collections/heritage-in-motion");
  await page.locator(".rf-mobile-menu").click();
  const mobileCollectionMenu = page.locator(".rf-mobile-links > details").first();
  await mobileCollectionMenu.locator("summary").click();
  await expect(mobileCollectionMenu).toContainText("View all");
  await expect(mobileCollectionMenu).toContainText("The Herald");
  await expect(mobileCollectionMenu).toContainText("The Navigator");
  await expect(mobileCollectionMenu).toContainText("View collection");

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/en/collections/heritage-in-motion");
  await page.locator(".rf-desktop-nav > button").nth(4).click();
  await expect(page).toHaveURL("https://refolks.space/");

  await page.goto("/en/collections/heritage-in-motion");
  await page.locator(".rf-logo").click();
  await expect(page).toHaveURL("https://refolks.space/");

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/vi");
  await page.locator(".rf-mobile-menu").click();
  await page.locator(".rf-mobile-about").click();
  await expect(page).toHaveURL("https://refolks.space/");
});
