// UX review round 2: language tags, self-hosted font, picture pickers, the home page note,
// Big screen placement, and friendly error and offline states.
import { test, expect } from "@playwright/test";

test("pages are marked English, and the Spanish word is marked Spanish", async ({ page }) => {
  await page.goto("/animals.html");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator(".spanish-word")).toHaveAttribute("lang", "es");
});

test("the Nunito font comes from this site, not Google", async ({ page }) => {
  const outside = [];
  page.on("request", request => {
    if (/fonts\.(googleapis|gstatic)\.com/.test(request.url())) outside.push(request.url());
  });
  await page.goto("/index.html");
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.fonts.check('800 20px "Nunito"'))).toBe(true);
  expect(outside).toEqual([]);
});

test("Printables: topic cards first, then the sheets, all by keyboard", async ({ page }) => {
  await page.goto("/printables.html");
  await expect(page.locator("select")).toHaveCount(0);
  await expect(page.locator("#sheets")).toBeHidden();
  await page.getByRole("button", { name: "Seasons" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#sheets")).toBeVisible();
  await expect(page.locator("#sheets-heading")).toBeFocused();
  await expect(page.locator(".sheet-item")).toHaveCount(4);
});

test("Printables: choosing a topic hides the other topics, and All topics brings them back", async ({ page }) => {
  await page.goto("/printables.html");
  await page.getByRole("button", { name: "Christmas" }).click();
  await expect(page.locator("#topic-grid")).toBeHidden();
  await expect(page.locator("#topic-heading")).toBeHidden();
  await expect(page.locator("#sheets-heading")).toHaveText("Printables for Christmas");
  await expect(page.locator(".sheet-item h3", { hasText: "Christmas topic pack" })).toHaveCount(1);
  await page.getByRole("button", { name: "All topics" }).click();
  await expect(page.locator("#topic-grid")).toBeVisible();
  await expect(page.locator("#sheets")).toBeHidden();
  // a link that names a topic opens with only that topic showing
  await page.goto("/printables.html?topic=christmas");
  await expect(page.locator("#topic-grid")).toBeHidden();
  await expect(page.locator("#sheets")).toBeVisible();
});

test("Class games: nothing is chosen until a topic is picked; a link can name one", async ({ page }) => {
  await page.goto("/classroom-game.html");
  await expect(page.locator("#game-choices")).toBeHidden();
  await page.goto("/classroom-game.html?topic=weather");
  await expect(page.locator("#game-choices")).toBeVisible();
  await expect(page.locator("#game-grid .pick-card").first()).toContainText("Team Challenge");
});

test("the How to use note is closed on phones and open on wider screens", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/index.html");
  expect(await page.locator("#how-to").evaluate(el => el.open)).toBe(false);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/index.html");
  expect(await page.locator("#how-to").evaluate(el => el.open)).toBe(true);
});

test("Big screen sits in the game's own row, not in the top bar", async ({ page }) => {
  await page.goto("/game.html?topic=animals");
  await expect(page.locator(".page-nav [data-big-screen]")).toHaveCount(0);
  await expect(page.locator(".links [data-big-screen]")).toHaveCount(1);
});

test("a device that can't speak gets a friendly note, not silence", async ({ page }) => {
  await page.addInitScript(() => { delete window.speechSynthesis; });
  await page.goto("/animals.html");
  await page.locator(".card .speak").click();
  await expect(page.locator(".message")).toContainText("can't read words aloud");
  await expect(page.locator(".message a")).toHaveAttribute("href", "voice-help.html");
});

test("a missing sheet and a broken picture show friendly notes", async ({ page }) => {
  await page.goto("/pdf-view.html?file=printables/worksheets/not-there.pdf&name=Not%20there.pdf");
  await expect(page.locator("#problem-title")).toHaveText("We couldn't find this sheet");
  await expect(page.getByRole("link", { name: "Back to Printables" })).toBeVisible();

  await page.goto("/animals.html");
  await page.evaluate(() => { document.getElementById("picture").src = "images/animals/not-there.webp"; });
  await expect(page.locator("#picture")).toHaveAttribute("alt", /picture/);
  expect(await page.locator("#picture").evaluate(img => img.src.startsWith("data:image/svg+xml"))).toBe(true);
});

test("offline, a page that isn't saved shows the friendly offline page", async ({ page, context }) => {
  await page.goto("/index.html");
  // Wait until the service worker has saved the app and controls the page
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await context.setOffline(true);
  await page.goto("/a-page-that-was-never-saved.html");
  await expect(page.getByRole("heading", { name: "You're offline" })).toBeVisible();
  await context.setOffline(false);
});

test("moving between pages logs no errors", async ({ page }) => {
  const errors = [];
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  page.on("pageerror", error => errors.push(error.message));
  for (const path of ["/index.html", "/animals.html", "/printables.html", "/classroom-game.html", "/game.html?topic=animals"]) {
    await page.goto(path);
  }
  expect(errors).toEqual([]);
});

test("on a 1280x800 screen the picture is big and Options is visible without scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/animals.html");
  await page.waitForTimeout(600); // let the card's entrance animation finish
  const options = await page.locator("#options-btn").boundingBox();
  expect(options.y + options.height).toBeLessThanOrEqual(800);
  // The picture as drawn (object-fit: contain), at least as big as before the UX review (308x232)
  const drawn = await page.locator("#picture").evaluate(img => {
    const box = img.getBoundingClientRect();
    const style = getComputedStyle(img);
    const w = box.width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    const h = box.height - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
    const ratio = img.naturalWidth / img.naturalHeight;
    const width = Math.min(w, h * ratio);
    return { width, height: width / ratio };
  });
  expect(drawn.width).toBeGreaterThanOrEqual(308);
  expect(drawn.height).toBeGreaterThanOrEqual(232);
});
