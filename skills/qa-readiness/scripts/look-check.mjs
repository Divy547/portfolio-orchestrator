#!/usr/bin/env node
// Opens a page at four widths, screenshots it and reports layout and accessibility problems.
// Usage: node look-check.mjs <file.html | http://localhost:PORT/path> [--dark] [--out dir] [--widths 390,1440] [--wait ms]
// Exit 0: no errors. 1: errors found. 2: could not run.
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";

const args = process.argv.slice(2);
const flag = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args[i + 1]; };
const valued = new Set(["--out", "--widths", "--wait"]);
const target = args.find((a, i) => !a.startsWith("--") && !valued.has(args[i - 1]));
if (!target) { console.error("usage: node look-check.mjs <file.html | url> [--dark] [--out dir] [--widths 390,1440] [--wait ms]"); process.exit(2); }
const isUrl = /^https?:/.test(target);
if (!isUrl && !existsSync(target)) { console.error(`No such file: ${target}`); process.exit(2); }
// Local files are answered under http://localhost without opening a port, so fonts and modules load as they would when hosted.
const HOST = "http://localhost:1";
const url = isUrl ? target : HOST + path.resolve(target).split(path.sep).map(encodeURIComponent).join("/");
const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".avif": "image/avif", ".gif": "image/gif", ".woff2": "font/woff2", ".woff": "font/woff", ".mp4": "video/mp4", ".webm": "video/webm" };
const serve = async (route) => {
  const file = decodeURIComponent(new URL(route.request().url()).pathname);
  try { await route.fulfill({ body: await readFile(file), contentType: TYPES[path.extname(file).toLowerCase()] || "application/octet-stream" }); }
  catch { await route.fulfill({ status: 404, body: "" }); }
};
const out = path.resolve(flag("out", ".portfolio/review/look-check"));
const widths = flag("widths", "320,390,768,1440").split(",").map(Number);
const wait = Number(flag("wait", 700));
const dark = args.includes("--dark");

function loadPlaywright() {
  const roots = [process.cwd()];
  try { const g = execSync("npm root -g", { encoding: "utf8" }).trim(); roots.push(path.join(g, "@playwright/cli"), g); } catch {}
  for (const r of roots) for (const n of ["playwright", "playwright-core", "@playwright/test"])
    try { const p = createRequire(path.join(r, "x.js"))(n); if (p.chromium) return p; } catch {}
  return null;
}
async function launch({ chromium }) {
  const tries = [{}, { channel: "chrome" }];
  const cache = process.env.PLAYWRIGHT_BROWSERS_PATH || path.join(homedir(), ".cache/ms-playwright");
  if (existsSync(cache)) for (const d of readdirSync(cache).filter((d) => d.startsWith("chromium")).sort().reverse())
    for (const f of ["chrome-headless-shell-linux64/chrome-headless-shell", "chrome-linux/headless_shell", "chrome-linux64/chrome", "chrome-linux/chrome"])
      if (existsSync(path.join(cache, d, f))) tries.push({ executablePath: path.join(cache, d, f) });
  for (const t of tries) try { return await chromium.launch(t); } catch {}
  return null;
}

// Runs in the page.
function audit(touch) {
  const name = (e) => {
    const t = (e.getAttribute("aria-label") || e.innerText || e.getAttribute("name") || "").trim().replace(/\s+/g, " ").slice(0, 36);
    return `<${e.tagName.toLowerCase()}${e.id ? "#" + e.id : e.classList[0] ? "." + e.classList[0] : ""}>${t ? ` "${t}"` : ""}`;
  };
  const shown = (e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && e.getBoundingClientRect().width > 0;
  const cv = document.createElement("canvas"); cv.width = cv.height = 1;
  const cx = cv.getContext("2d", { willReadFrequently: true });
  const rgba = (c) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const over = (a, b) => [0, 1, 2].map((i) => a[i] * a[3] + b[i] * (1 - a[3])).concat(1);
  const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const back = (e) => { // null when a picture or gradient makes it unknowable here
    const layers = [];
    for (let n = e; n; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.backgroundImage !== "none" || Number(s.opacity) < 1) return null;
      const c = rgba(s.backgroundColor); if (c[3] > 0) layers.push(c); if (c[3] === 1) break;
      // A sliding pill: an earlier, absolutely placed sibling that sits behind this text
      const r = n.getBoundingClientRect(); let pill = null;
      for (let q = n.previousElementSibling; q && !pill; q = q.previousElementSibling) {
        const t = getComputedStyle(q), b = q.getBoundingClientRect(), pc = rgba(t.backgroundColor);
        if (t.position === "absolute" && Number(t.opacity) === 1 && pc[3] === 1 && b.left <= r.left + 1 && b.right >= r.right - 1 && b.top <= r.top + 1 && b.bottom >= r.bottom - 1) pill = pc;
      }
      if (pill) { layers.push(pill); break; }
      if (["absolute", "fixed"].includes(s.position) && c[3] < 1) return null;
    }
    const base = getComputedStyle(document.documentElement).colorScheme.includes("dark") && matchMedia("(prefers-color-scheme: dark)").matches ? [18, 18, 18, 1] : [255, 255, 255, 1];
    return layers.reverse().reduce((b, l) => over(l, b), base);
  };
  const errors = [], warnings = [], W = document.documentElement.clientWidth;

  const clipped = [document.documentElement, document.body].some((n) => ["clip", "hidden"].includes(getComputedStyle(n).overflowX));
  const inClip = (e) => { for (let n = e.parentElement; n && n !== document.body; n = n.parentElement) if (getComputedStyle(n).overflowX !== "visible") return true; return false; };
  const wide = [...document.body.querySelectorAll("*")].filter((e) => { const r = e.getBoundingClientRect(); return shown(e) && r.right > W + 1 && r.left < W && !inClip(e); });
  if (document.documentElement.scrollWidth > W + 1) errors.push(`page scrolls sideways: ${wide.slice(0, 3).map(name).join(", ") || "source not found"}`);
  else if (clipped && wide.length) warnings.push(`cut off at the right edge: ${wide.slice(0, 3).map(name).join(", ")}`);

  const controls = [...document.querySelectorAll("a[href],button,input:not([type=hidden]),select,textarea,[role=button]")].filter(shown);
  for (const e of controls) {
    const labelled = e.getAttribute("aria-label") || e.getAttribute("aria-labelledby") || e.title || e.labels?.length || (!/INPUT|SELECT|TEXTAREA/.test(e.tagName) && (e.innerText?.trim() || e.textContent.trim() || e.querySelector("img[alt]:not([alt=''])"))) || /submit|button|reset/.test(e.type) && e.value;
    if (!labelled) errors.push(`control has no name: ${name(e)}`);
  }
  if (touch) {
    const small = controls.filter((e) => {
      if (getComputedStyle(e).display === "inline" && e.closest("p,li,dd,figcaption,blockquote")) return false; // links in text
      const box = (e.closest("label") || e.labels?.[0] && /checkbox|radio/.test(e.type) && e.labels[0] || e).getBoundingClientRect();
      return box.height < 43.5 || box.width < 43.5;
    });
    if (small.length) warnings.push(`${small.length} tap target(s) under 44px: ${small.slice(0, 5).map((e) => { const r = e.getBoundingClientRect(); return `${name(e)} ${Math.round(r.width)}x${Math.round(r.height)}`; }).join(", ")}`);
  }

  const low = new Map(); let unknown = 0;
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = walk.nextNode());) {
    const e = n.parentElement;
    if (!n.data.trim() || !e || /SCRIPT|STYLE|NOSCRIPT|TITLE/.test(e.tagName) || e.closest("svg,[aria-hidden=true],:disabled") || !shown(e)) continue;
    const s = getComputedStyle(e), b = back(e); if (!b) { unknown++; continue; }
    const f = over(rgba(s.color), b), [hi, lo] = [lum(f), lum(b)].sort((x, y) => y - x), ratio = (hi + 0.05) / (lo + 0.05);
    const px = parseFloat(s.fontSize), need = px >= 24 || (px >= 18.66 && Number(s.fontWeight) >= 700) ? 3 : 4.5;
    if (ratio < need) low.set(e, ratio.toFixed(1));
    if (px < 12) warnings.push(`text under 12px: ${name(e)}`);
  }
  for (const [e, r] of [...low].slice(0, 6)) errors.push(`contrast ${r}:1: ${name(e)}`);
  if (low.size > 6) errors.push(`…and ${low.size - 6} more low-contrast texts`);

  for (const i of document.images) {
    if (!i.hasAttribute("alt")) errors.push(`image without alt: ${i.currentSrc.split("/").pop().slice(0, 50)}`);
    if (i.complete && !i.naturalWidth && i.currentSrc) errors.push(`broken image: ${i.currentSrc.slice(-60)}`);
  }
  const h1 = [...document.querySelectorAll("h1")].filter((e) => e.checkVisibility()).length; if (h1 !== 1) warnings.push(`${h1} h1 headings`);
  if (!document.documentElement.lang) errors.push("html has no lang");
  if (!document.title) errors.push("page has no title");
  return { errors, warnings: [...new Set(warnings)], unknown };
}
// Text that stays invisible when motion is reduced.
const hiddenText = () => [...document.querySelectorAll("h1,h2,h3,p,li,a,button")].filter((e) => {
  if (!e.textContent.trim() || e.closest("dialog:not([open]),[popover]:not(:popover-open),[hidden],[aria-hidden=true],details:not([open])")) return false;
  return e.checkVisibility() && !e.checkVisibility({ opacityProperty: true });
}).slice(0, 4).map((e) => e.textContent.trim().slice(0, 40));

const pw = loadPlaywright();
if (!pw) { console.error("Playwright not found. Run this from the site folder, after npm install."); process.exit(2); }
const browser = await launch(pw);
if (!browser) { console.error("No Chromium found. Run: npx playwright install chromium"); process.exit(2); }
mkdirSync(out, { recursive: true });

async function view(width, reduced) {
  const touch = width < 1024, height = width < 600 ? 844 : width < 1024 ? 1024 : 900;
  const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: touch, colorScheme: dark ? "dark" : "light", reducedMotion: reduced ? "reduce" : "no-preference" });
  if (!isUrl) await ctx.route(`${HOST}/**`, serve);
  const page = await ctx.newPage(), errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(`console: ${m.text().slice(0, 160)}`));
  page.on("pageerror", (e) => errors.push(`script error: ${e.message.slice(0, 160)}`));
  page.on("response", (r) => r.status() >= 400 && errors.push(`${r.status()}: ${r.url().slice(0, 120)}`));
  try {
    await page.goto(url, { waitUntil: "load", timeout: 20000 });
    await page.evaluate(() => Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 3000))]));
    await page.waitForTimeout(wait);
    const tag = `${width}${dark ? "-dark" : ""}`;
    if (reduced) {
      const hidden = await page.evaluate(hiddenText);
      return { label: `reduced motion (${width})`, errors: hidden.length ? [`content stays hidden: ${hidden.join(" | ")}`] : [], warnings: [] };
    }
    await page.screenshot({ path: path.join(out, `${tag}-first.png`) });
    await page.evaluate(async () => { const h = Math.min(document.body.scrollHeight, 20000); for (let y = 0; y < h; y += innerHeight * 0.8) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 90)); } scrollTo(0, 0); });
    await page.waitForTimeout(400);
    const a = await page.evaluate(audit, touch);
    await page.screenshot({ path: path.join(out, `${tag}-full.png`), fullPage: true });
    return { label: String(width), errors: [...errors, ...a.errors], warnings: a.warnings, unknown: a.unknown };
  } catch (e) { return { label: String(width), errors: [...errors, `could not check: ${e.message.split("\n")[0]}`], warnings: [] }; }
  finally { await ctx.close(); }
}
const results = await Promise.all([...widths.map((w) => view(w, false)), view(widths.at(-1), true)]);
await browser.close();
let bad = 0;
for (const r of results) {
  console.log(`\n${r.label}: ${r.errors.length ? `${r.errors.length} error(s)` : "ok"}`);
  for (const e of new Set(r.errors)) { bad++; console.log(`  ERROR  ${e}`); }
  for (const w of r.warnings) console.log(`  check  ${w}`);
  if (r.unknown) console.log(`  look   ${r.unknown} text(s) over an image, gradient or transparency: judge contrast by eye`);
}
console.log(`\nScreenshots: ${out}\nNow look at them. This finds breakage, not bad design.`);
process.exit(bad ? 1 : 0);
