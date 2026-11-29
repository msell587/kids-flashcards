import { defineConfig } from "vite";
import { readdirSync, cpSync, copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve, sep } from "node:path";
import { isGatedSheet } from "./sheet-access.js";

// Every HTML page in the project root becomes an entry point of the build
const pages = readdirSync(".").filter((file) => file.endsWith(".html"));

// Gated coloring sheets are sent by the Google Apps Script, never copied into the public site
const notGated = (src) => !isGatedSheet(src.split(sep).join("/"));

// Classic scripts, the manifest and the media folders are not bundled by Vite,
// so copy them into the build output unchanged.
const scripts = readdirSync(".").filter(
  (file) => file.endsWith(".js") && file !== "vite.config.js"
);
const folders = ["images", "icons", "printables"];
const extras = ["manifest.webmanifest"];

function copyStaticFiles() {
  let outDir = "dist";
  let builtAssets = [];
  return {
    name: "copy-static-files",
    // Copy into the folder the build actually writes to, also when --outDir is given
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    // Remember the hashed names the build gave the stylesheets and fonts (e.g. assets/theme-1a2b3c.css)
    writeBundle(_options, bundle) {
      builtAssets = Object.keys(bundle).filter((file) => /\.(css|woff2)$/.test(file)).sort();
    },
    closeBundle() {
      for (const file of [...scripts, ...extras]) {
        copyFileSync(file, resolve(outDir, file));
      }
      for (const folder of folders) {
        if (existsSync(folder)) cpSync(folder, resolve(outDir, folder), { recursive: true, filter: notGated });
      }
      // The service worker saves the built stylesheets and fonts for offline use
      const sw = resolve(outDir, "sw.js");
      const source = readFileSync(sw, "utf8");
      const slot = "const BUILT_ASSETS = [];";
      if (!source.includes(slot)) throw new Error("sw.js has no BUILT_ASSETS slot to fill");
      writeFileSync(sw, source.replace(slot, "const BUILT_ASSETS = " + JSON.stringify(builtAssets) + ";"));
    },
  };
}

export default defineConfig({
  plugins: [copyStaticFiles()],
  // Relative asset paths, so the site works under any address (for example a GitHub Pages project path)
  base: "./",
  build: {
    rollupOptions: {
      input: Object.fromEntries(
        pages.map((page) => [page.replace(/\.html$/, ""), resolve(page)])
      ),
    },
  },
});
