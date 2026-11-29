// Takes the UX review screenshots for the portfolio case study.
// Usage: start the local server (port 8124, see .claude/launch.json), then
//   node scripts/ux-screenshots.mjs before            (round 1)
//   node scripts/ux-screenshots.mjs after
//   node scripts/ux-screenshots.mjs round-2/before    (round 2)
//   node scripts/ux-screenshots.mjs round-2/after
// Each page is shot at desktop (1280x800) and phone (390x844) size, as a full-page image,
// in a fresh browser profile, so no saved options or stars change what is shown.
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";

// Each round shoots the pages its changes touch: [file name, address]
const ROUND_1 = ["index", "animals", "game", "teacher", "printables", "classroom-game"].map(name => [name, `${name}.html`]);
const ROUND_2 = [
  ["index", "index.html"],
  ["printables", "printables.html"],
  ["classroom-game", "classroom-game.html"],
  ["game", "game.html"],
  ["what-can-it-do", "what-can-it-do.html"],
  // A colouring sheet that cannot be found, to show the error message
  ["sheet-missing", "pdf-view.html?file=images/coloring-sheets/missing.pdf&name=Missing%20sheet.pdf"],
  ["privacy", "privacy.html"],
];
const SETS = { "before": ROUND_1, "after": ROUND_1, "round-2/before": ROUND_2, "round-2/after": ROUND_2 };

const stage = process.argv[2];
if (!SETS[stage]) {
  console.error("Say which set to take: " + Object.keys(SETS).join(", "));
  process.exit(1);
}
const base = process.env.BASE_URL || "http://localhost:8124";
const outDir = `docs/ux-review/${stage}`;
mkdirSync(outDir, { recursive: true });

const pages = SETS[stage];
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
  for (const [name, address] of pages) {
    const tab = await context.newPage();
    await tab.goto(`${base}/${address}`, { waitUntil: "networkidle" });
    // Let the entrance animations finish so nothing is caught half-faded
    await tab.waitForTimeout(2500);
    const file = `${outDir}/${name}-${size.name}.png`;
    await tab.screenshot({ path: file, fullPage: true });
    console.log("saved", file);
    await tab.close();
  }
  await context.close();
}
await browser.close();
