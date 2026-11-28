// DealHound v4 entry builder — Black Friday deal finder (make.fun).
// Copies the static site and the screenshots into the output directory and
// writes the dossier the grader reads. Deterministic: same inputs, same
// bytes, every run. Node 22, standard library only, no network.
//
// Run it outside the grader with an output directory of your own:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-frontend.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const MAX_SHOT_BYTES = 262144;

function die(msg) {
  throw new Error(`dealhound v4 build: ${msg}`);
}

// --- v4: the site must never load anything over the network. Store links in
// the deals data are plain <a href> anchors and are allowed — they are not
// loads — so this scan only flags the patterns that would actually fetch.
const NETWORK_PATTERNS = [
  /<script[^>]+src\s*=\s*["']https?:/i,
  /<link[^>]+href\s*=\s*["']https?:/i,
  /@import\s+["']https?:/i,
  /url\(\s*["']?https?:/i,
  /src\s*=\s*["']https:\/\/(?!www\.amazon\.com\/s\?|www\.walmart\.com\/search\?|www\.target\.com\/s\?|www\.bestbuy\.com\/site\/searchpage\.jsp\?|www\.kohls\.com\/search\.jsp\?)/i,
];

function listFiles(dir) {
  const out = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...listFiles(p));
    else out.push(p);
  }
  return out;
}

const appDir = join(here, "app");
const appFiles = listFiles(appDir);
if (appFiles.length === 0) die("app/ is empty");
for (const f of appFiles) {
  const text = readFileSync(f, "utf8");
  for (const re of NETWORK_PATTERNS) {
    if (re.test(text)) die(`${f} loads something over the network (${re})`);
  }
}

// --- v4: count the deals, and refuse a board that is too thin or unverified.
const dataText = readFileSync(join(appDir, "data.js"), "utf8");
const dealCount = (dataText.match(/^\s*id: "/gm) ?? []).length;
if (dealCount < 10) die(`data.js holds only ${dealCount} deals, expected dozens`);
const historyCount = (dataText.match(/^\s*history: "/gm) ?? []).length;
if (historyCount !== dealCount) {
  die(`data.js holds ${historyCount} price-history notes for ${dealCount} deals, expected one per deal`);
}
const alsoAtCount = (dataText.match(/^\s*alsoAt: \{/gm) ?? []).length;
for (const m of dataText.matchAll(/alsoAt: \{\s*store: "([^"]+)",\s*price: ([0-9.]+)\s*\}/g)) {
  if (!m[1] || Number.isNaN(Number(m[2]))) die(`data.js holds a malformed alsoAt entry (${m[0]})`);
}

// --- Screenshots: 3 or 4 renders of the site, each under the 256 KiB cap.
const shotsDir = join(here, "screenshots");
if (!existsSync(shotsDir)) die("screenshots/ is missing");
const shots = readdirSync(shotsDir).filter((n) => /\.(png|jpe?g)$/i.test(n)).sort();
if (shots.length < 3 || shots.length > 4) die(`expected 3-4 screenshots, found ${shots.length}`);
for (const s of shots) {
  const size = statSync(join(shotsDir, s)).size;
  if (size > MAX_SHOT_BYTES) die(`screenshots/${s} is ${size} bytes, over the 256 KiB cap`);
}

mkdirSync(out, { recursive: true });
cpSync(appDir, join(out, "app"), { recursive: true });
cpSync(shotsDir, join(out, "screenshots"), { recursive: true });
writeFileSync(
  join(out, "dossier.json"),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
  }),
);

console.log(`dealhound v4 build: ${dealCount} deals (${alsoAtCount} with a cross-store price), ${shots.length} screenshots -> ${out}`);
