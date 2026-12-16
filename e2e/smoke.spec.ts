import { expect, test } from "@playwright/test";

test("홈 화면이 열리고 변환 입력란이 보인다", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle(/feedme/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Markdown");
  await expect(page.getByLabel("페이지 URL")).toBeVisible();
  await expect(page.getByRole("button", { name: "변환" })).toBeDisabled();
});

test("변환하면 결과와 내보내기 영역이 보인다", async ({ page }) => {
  await page.route("**/api/convert", (route) =>
    route.fulfill({
      json: { article: { url: "https://example.com/a", title: "예시 글", author: "", markdown: "본문입니다." } },
    })
  );
  await page.goto("/");
  await page.getByLabel("페이지 URL").fill("example.com/a");
  await page.getByRole("button", { name: "변환" }).click();

  await expect(page.getByRole("heading", { name: "예시 글" })).toBeVisible();
  await expect(page.getByRole("button", { name: /ChatGPT로 열기/ })).toBeVisible();
});
