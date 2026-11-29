// UX review checks: the speaker button, the shared Back/Home bar, reduced motion and keyboard focus.
import { test, expect } from "@playwright/test";

test("the speaker button shows by default and tapping the picture says the word", async ({ page }) => {
  await page.goto("/animals.html");
  const speaker = page.locator(".card .speak");
  await expect(speaker).toBeVisible();
  // Layout height, so the card's entrance animation (a brief scale) does not affect it
  const height = await speaker.evaluate((el) => el.offsetHeight);
  expect(height).toBeGreaterThanOrEqual(56);

  await page.evaluate(() => {
    window.said = [];
    Voice.speak = (text) => window.said.push(text);
  });
  await page.locator("#picture").click();
  expect(await page.evaluate(() => window.said)).toEqual(["elephant"]);
});

test("a teacher can still switch the speaker button off, and it stays off", async ({ page }) => {
  await page.goto("/animals.html");
  await page.getByRole("button", { name: "Options" }).click();
  await page.locator("#speaker-btn").click();
  await expect(page.locator(".card .speak")).toBeHidden();
  await page.reload();
  await expect(page.locator(".card .speak")).toBeHidden();
});

test("pages one step from Home show only Back; deeper pages also show Home", async ({ page }) => {
  await page.goto("/index.html");
  await expect(page.locator(".page-nav")).toHaveCount(0);

  await page.goto("/animals.html");
  await expect(page.locator(".page-nav .nav-back")).toHaveText("← Back");
  await expect(page.locator(".page-nav .nav-home")).toHaveCount(0);

  await page.goto("/game.html?topic=animals");
  await expect(page.locator(".page-nav .nav-back")).toHaveAttribute("href", "animals.html");
  await expect(page.locator(".page-nav .nav-home")).toHaveCount(1);
  // Only one Back on the page
  await expect(page.getByRole("link", { name: /Back/ })).toHaveCount(1);
});

test("with reduced motion, tapping the picture does not animate it", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/animals.html");
  await page.evaluate(() => { Voice.speak = () => {}; });
  await page.locator("#picture").click();
  const seconds = await page.evaluate(() =>
    parseFloat(getComputedStyle(document.getElementById("picture")).animationDuration));
  expect(seconds).toBeLessThan(0.001);
});

test("keyboard focus shows an outline on Back and on the speaker button", async ({ page }) => {
  await page.goto("/animals.html");
  await page.keyboard.press("Tab");
  const back = await page.evaluate(() => {
    const el = document.activeElement;
    const style = getComputedStyle(el);
    return { cls: el.className, outline: style.outlineStyle, width: parseFloat(style.outlineWidth) };
  });
  expect(back.cls).toContain("nav-back");
  expect(back.outline).not.toBe("none");
  expect(back.width).toBeGreaterThanOrEqual(2);

  for (let i = 0; i < 15; i++) {
    if (await page.evaluate(() => document.activeElement.classList.contains("speak"))) break;
    await page.keyboard.press("Tab");
  }
  const speaker = await page.evaluate(() => {
    const el = document.activeElement;
    const style = getComputedStyle(el);
    return { isSpeaker: el.classList.contains("speak"), outline: style.outlineStyle };
  });
  expect(speaker.isSpeaker).toBe(true);
  expect(speaker.outline).not.toBe("none");
});
