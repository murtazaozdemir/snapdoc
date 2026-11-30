/*
 * SnapDoc build step.
 *
 * Produces a ship-ready, MINIFIED (not obfuscated) copy of the extension in
 * ./dist. Keep this repo (and the clean source) PRIVATE; upload only the
 * zipped dist/ to the Chrome Web Store.
 *
 * Usage:
 *   npm install      (once)
 *   npm run build    (creates ./dist)
 *   then zip the CONTENTS of ./dist for the Web Store.
 *
 * Notes:
 * - v1.7.2 was rejected by Chrome Web Store review for obfuscated code
 *   (control-flow flattening, hex identifiers, encoded string arrays via
 *   javascript-obfuscator). Program Policies allow minification but not
 *   obfuscation, so this step now uses esbuild's standard minifier only
 *   (whitespace/identifier shortening, no control-flow rewriting or string
 *   encoding).
 * - Minification still raises the effort to copy/rebrand but cannot make
 *   client-side extension code truly private. Real protection for paid
 *   features belongs on a server (see MONETIZATION.md).
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import * as esbuild from "esbuild";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SRC = __dirname;
const DIST = path.join(SRC, "dist");

// JS files to minify.
const JS_FILES = [
  "pdf.js",
  "zip.js",
  "ooxml.js",
  "detect.js",
  "encode.js",
  "content.js",
  "popup.js",
];

// Files copied as-is (needed for the extension to run / legal pages).
const COPY_FILES = [
  "manifest.json",
  "popup.html",
  "privacy.html",
  "terms.html",
  "icon16.png",
  "icon48.png",
  "icon128.png",
];

function resetDist() {
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(DIST, { recursive: true });
}

async function minifyFile(name) {
  const code = fs.readFileSync(path.join(SRC, name), "utf8");
  const result = await esbuild.transform(code, {
    minify: true,
    target: "chrome100",
  });
  fs.writeFileSync(path.join(DIST, name), result.code, "utf8");
  console.log("  minified  ", name);
}

function copyFile(name) {
  const from = path.join(SRC, name);
  if (!fs.existsSync(from)) {
    console.warn("  (skip, missing)", name);
    return;
  }
  fs.copyFileSync(from, path.join(DIST, name));
  console.log("  copied    ", name);
}

console.log("Building SnapDoc → dist/");
resetDist();
for (const name of JS_FILES) {
  await minifyFile(name);
}
COPY_FILES.forEach(copyFile);
console.log("Done. Zip the CONTENTS of dist/ and upload to the Chrome Web Store.");
