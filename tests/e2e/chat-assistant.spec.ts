import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("refolks-member-dismissed", String(Date.now()));
    localStorage.setItem("refolks-event-dismissed", String(Date.now()));
  });
});

test("answers from the current catalogue and switches to the latest message language", async ({
  page,
}) => {
  await page.goto("/vi");
  await page.locator(".rf-chat-trigger").click();
  await page.getByRole("button", { name: "Giá sản phẩm" }).click();
  await expect(page.locator(".rf-chat-messages")).toContainText("3.290.000₫");
  await expect(page.locator(".rf-chat-messages")).toContainText("3.490.000₫");
  await expect(page.locator(".rf-chat-messages")).toContainText("3.090.000₫");
  await expect(page.locator(".rf-chat-messages")).toContainText("1.090.000₫");
  await expect(page.locator(".rf-chat-messages")).toContainText("1.290.000₫");
  await expect(page.locator(".rf-chat-messages")).toContainText("790.000₫");
  await expect(page.locator(".rf-chat-messages")).toContainText("Coming soon");

  const input = page.getByRole("textbox", { name: "Viết câu hỏi…" });
  await input.fill("The Herald 색상 알려 주세요");
  await input.press("Enter");
  await expect(page.locator(".rf-chat-bot").last()).toContainText("크림색");
});

test("redacts card and OTP data from the visible and stored chat history", async ({
  page,
}) => {
  await page.goto("/en");
  await page.locator(".rf-chat-trigger").click();
  const input = page.getByRole("textbox", { name: "Ask a question…" });
  await input.fill("My card number is 4111 1111 1111 1111");
  await input.press("Enter");

  await expect(page.locator(".rf-chat-user").last()).toHaveText("••••••");
  await expect(page.locator(".rf-chat-bot").last()).toContainText(
    "Please don't share card numbers",
  );
  const storedHistory = await page.evaluate(() =>
    Object.entries(sessionStorage)
      .filter(([key]) => key.startsWith("refolks-chat-v2-"))
      .map(([, value]) => value)
      .join(" "),
  );
  expect(storedHistory).not.toContain("4111 1111 1111 1111");
});

test("keeps the gift keychain unpriced and links to newsletter sign-up", async ({
  page,
}) => {
  await page.goto("/en");
  await page.locator(".rf-chat-trigger").click();
  const input = page.getByRole("textbox", { name: "Ask a question…" });
  await input.fill("What is the price of The Storyteller?");
  await input.press("Enter");

  const response = page.locator(".rf-chat-bot").last();
  await expect(response).toContainText("The Storyteller is a gift with purchase");
  await expect(response).toContainText("no separate price");
  await expect(response).not.toContainText("VND");
  await response.getByRole("button", { name: "Newsletter sign-up" }).click();
  await expect(page).toHaveURL(/\/en\/#contact$/);
  await expect(page.locator("#contact")).toBeInViewport();
});

test("chat remains within the viewport at the required responsive widths", async ({
  page,
}) => {
  await page.goto("/vi");
  await page.locator(".rf-chat-trigger").click();

  const viewports = [
    { width: 360, height: 800 },
    { width: 390, height: 844 },
    { width: 768, height: 1024 },
    { width: 1024, height: 768 },
    { width: 1440, height: 900 },
  ];
  for (const { width, height } of viewports) {
    await page.setViewportSize({ width, height });
    await expect(page.locator(".rf-chat-panel")).toBeVisible();
    if (width === 390 || width === 1440) {
      await page.screenshot({
        path: `test-results/chat-assistant-${width}.png`,
      });
    }
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow, `chat at ${width}px`).toBeLessThanOrEqual(1);
  }
});
