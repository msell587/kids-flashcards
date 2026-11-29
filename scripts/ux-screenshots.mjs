// Takes the UX review screenshots for the portfolio case study.
// Usage: start the local server (port 8124, see .claude/launch.json), then
//   node scripts/ux-screenshots.mjs before
//   node scripts/ux-screenshots.mjs after
// Each page is shot at desktop (1280x800) and phone (390x844) size, as a full-page image,
// in a fresh browser profile, so no saved options or stars change what is shown.
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";

const stage = process.argv[2];
if (!["before", "after"].includes(stage)) {
  console.error('Say which set to take: "before" or "after"');
  process.exit(1);
}
const base = process.env.BASE_URL || "http://localhost:8124";
const outDir = `docs/ux-review/${stage}`;
mkdirSync(outDir, { recursive: true });

const pages = ["index.html", "animals.html", "game.html", "teacher.html", "printables.html", "classroom-game.html"];
const sizes = [
  { name: "desktop", width: 1280, height: 800 },
  { name: "phone", width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
];

const browser = await chromium.launch();
for (const size of sizes) {
  const context = await browser.newContext({
    viewport: { width: size.width, height: size.height },
    isMobile: Boolean(size.isMobile),
    hasTouch: Boolean(size.hasTouch),
    deviceScaleFactor: size.deviceScaleFactor || 1,
    // Turn off the service worker so every shot shows the files as they are on disk
    serviceWorkers: "block",
  });
  for (const page of pages) {
    const tab = await context.newPage();
    await tab.goto(`${base}/${page}`, { waitUntil: "networkidle" });
    // Let the entrance animations finish so nothing is caught half-faded
    await tab.waitForTimeout(2500);
    const file = `${outDir}/${page.replace(".html", "")}-${size.name}.png`;
    await tab.screenshot({ path: file, fullPage: true });
    console.log("saved", file);
    await tab.close();
  }
  await context.close();
}
await browser.close();
