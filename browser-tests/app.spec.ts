import { test, expect } from "@playwright/test";
import bank from "../src/question-bank.json" with { type: "json" };
test("study, duplicate answer, refresh, pause and resume", async ({ page }) => {
  await page.goto("");
  await page.getByRole("button", { name: /Rapid Review/ }).click();
  const q = await page.locator(".question-card h1").innerText();
  await page.locator(".answer").first().dblclick();
  await expect(page.locator(".feedback")).toBeVisible();
  await page.reload();
  await expect(page.locator(".question-card h1")).toHaveText(q);
  await expect(page.locator(".answer").first()).toBeDisabled();
  const data = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("hha-midterm-prep-v1")!),
  );
  expect(
    Object.values(data.stats).reduce(
      (n: number, s: unknown) => n + (s as { attempts: number }).attempts,
      0,
    ),
  ).toBe(1);
  await page.getByRole("button", { name: "Pause & exit" }).click();
  await page.getByRole("button", { name: /Continue studying/ }).click();
  await expect(page.locator(".question-card h1")).toHaveText(q);
});
test("mock defers explanations, scores skipped answers, reviews and retries", async ({
  page,
}) => {
  await page.goto("");
  await page.getByRole("button", { name: /Mock Midterm/ }).click();
  await page.getByRole("button", { name: "Start mock midterm" }).click();
  await page.locator(".answer").first().click();
  await expect(page.locator(".feedback")).toContainText("after you finish");
  await expect(page.locator(".answer.correct")).toHaveCount(0);
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  for (let i = 1; i < 25; i++) {
    await page.getByRole("button", { name: "Skip question" }).click();
    await page
      .getByRole("button", {
        name: i === 24 ? "See my results" : "Continue",
        exact: true,
      })
      .click();
    if (i < 24)
      await expect(page.locator(".quiz-progress")).toContainText(
        `Question ${i + 2} of 25`,
      );
    await page.waitForTimeout(360);
  }
  await expect(page.locator(".result-stats")).toContainText("24");
  await page
    .getByRole("button", { name: "Review incorrect & skipped answers" })
    .click();
  await expect(page.locator(".review-card").first()).toContainText(
    "Correct answer:",
  );
  await page.getByRole("button", { name: /Retry missed questions/ }).click();
  await expect(page.locator(".quiz-nav")).toContainText("Review Mistakes");
});
test("reset needs confirmation and can be cancelled", async ({ page }) => {
  await page.goto("");
  await page.getByRole("button", { name: "Study settings" }).click();
  await page.getByRole("button", { name: "Reset study progress" }).click();
  await expect(
    page.getByRole("button", { name: "Yes, reset everything" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Keep my progress" }).click();
  await expect(
    page.getByRole("button", { name: "Yes, reset everything" }),
  ).toHaveCount(0);
});
for (const [name, width, height] of [
  ["mobile", 390, 844],
  ["tablet", 820, 1180],
  ["desktop", 1440, 1000],
] as const)
  test(`${name} layout, large text and dark mode`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("");
    await expect(
      page.getByRole("heading", { name: /A little practice/ }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.waitForTimeout(500);
    await page.screenshot({
      path: `test-results/${name}-home.png`,
      fullPage: true,
    });
    await page.getByRole("button", { name: "Study settings" }).click();
    await page.getByLabel("Larger text").check();
    await page.getByLabel("Dark mode", { exact: true }).check();
    await page.getByRole("button", { name: "Close dialog" }).click();
    await page.getByRole("button", { name: /Rapid Review/ }).click();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.waitForTimeout(500);
    await page.screenshot({
      path: `test-results/${name}-question-dark-large.png`,
      fullPage: true,
    });
    await page.getByRole("button", { name: "Pause & exit" }).click();
    await page.reload();
    expect(await page.locator("html").getAttribute("data-theme")).toBe("dark");
  });
test("correct answer and workbook explanation preserved after option shuffle", async ({
  page,
}) => {
  await page.goto("");
  await page.getByRole("button", { name: /Rapid Review/ }).click();
  const text = await page.locator(".question-card h1").innerText();
  const q = bank.questions.find((q) => q.question === text)!;
  await page
    .getByRole("button", {
      name: new RegExp(
        q.options
          .find((o) => o.id === q.correctOptionId)!
          .text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      ),
    })
    .click();
  await expect(page.locator(".feedback")).toContainText("Well done");
  await expect(page.locator(".feedback")).toContainText(q.explanation);
  await expect(page.locator(".feedback")).toContainText(
    `Workbook page ${q.sourcePage}`,
  );
});
test("empty mistakes, chapter selection, keyboard navigation and corrupted storage recovery", async ({
  page,
}) => {
  await page.goto("");
  await page.evaluate(() =>
    localStorage.setItem("hha-midterm-prep-v1", "broken"),
  );
  await page.reload();
  await page.getByRole("button", { name: /Review Mistakes/ }).click();
  await expect(
    page.getByRole("heading", { name: "A fresh slate." }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /Study by Chapter/ }).click();
  await page.getByRole("button", { name: /Legal and Ethical Issues/ }).click();
  await expect(page.locator(".quiz-progress")).toContainText("of 17");
  await expect(page.locator(".question-card .eyebrow")).toContainText(
    "CHAPTER 3",
  );
  await page.locator(".answer").first().focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".feedback")).toBeVisible();
  await page.setViewportSize({ width: 844, height: 390 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
