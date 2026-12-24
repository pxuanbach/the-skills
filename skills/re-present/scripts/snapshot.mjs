#!/usr/bin/env node
// Proof snapshots for the diagrams on a built page (the "look at it" step).
//
//   node snapshot.mjs <page.html> [outDir]
//
// For every diagram on the page it steps through each frame at a laptop width (1100 px)
// and a phone width (390 px), saves one PNG per frame, and reports console errors and
// horizontal overflow. A page with translations is measured in every language (?lang=<code>), and the PNGs are prefixed with the code. It also measures each frame for collisions: an edge label on a node,
// two labels on each other, an arrow passing behind a node it does not join, and the step
// callout covering a lit node. Open the PNGs and check them against the list in
// references/illustration-guide.md section 7b. Needs Playwright (npm i -g playwright);
// without it the script says so and exits 0, because the page itself does not need it.

import { createRequire } from "node:module";
import { execSync } from "node:child_process";
import path from "node:path";
import fs from "node:fs";
import { pathToFileURL } from "node:url";

const [, , pageArg, outArg] = process.argv;
if (!pageArg) { console.error("usage: node snapshot.mjs <page.html> [outDir]"); process.exit(2); }
const page = path.resolve(pageArg);
const out = path.resolve(outArg || path.join(path.dirname(page), "snapshots"));

let chromium;
try {
  const req = createRequire(import.meta.url);
  try { ({ chromium } = req("playwright")); }
  catch { const g = execSync("npm root -g", { encoding: "utf8" }).trim(); ({ chromium } = createRequire(path.join(g, "x.js"))("playwright")); }
} catch {
  console.log("SKIP   Playwright is not installed, so no snapshots were taken. Install it (npm i -g playwright) or open the page in a browser and step through each diagram.");
  process.exit(0);
}

// Runs in the page: boxes that should not overlap in the frame on screen now.
function collisions(fig) {
  const shrink = (r, k) => ({ l: r.left + k, r: r.right - k, t: r.top + k, b: r.bottom - k });
  const hit = (a, b) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
  const shown = (el) => el.getBoundingClientRect().width > 0 && getComputedStyle(el).opacity !== "0";
  const nodes = [...fig.querySelectorAll(".n")].map((g) => ({ id: g.getAttribute("data-id"), on: g.classList.contains("on"), box: shrink((g.querySelector("path.shp") || g.querySelector("rect")).getBoundingClientRect(), 2) }));
  const labels = [...fig.querySelectorAll(".e .el, .lane text")].filter((t) => t.textContent.trim() && shown(t)).map((t) => ({ text: t.textContent.trim(), box: shrink(t.getBoundingClientRect(), 1) }));
  const out = [];
  for (const lb of labels) for (const n of nodes) if (hit(lb.box, n.box)) out.push(`label "${lb.text}" sits on node "${n.id}"`);
  labels.forEach((a, j) => labels.slice(j + 1).forEach((b) => { if (hit(a.box, b.box)) out.push(`labels "${a.text}" and "${b.text}" overlap`); }));
  // an arrow that passes behind a node it does not start or end at hides itself and misleads
  const inside = (pt, b, pad) => pt.x > b.l - pad && pt.x < b.r + pad && pt.y > b.t - pad && pt.y < b.b + pad;
  for (const line of fig.querySelectorAll(".e .line")) {
    const len = line.getTotalLength(), m = line.getScreenCTM(); if (!len || !m) continue;
    const pts = Array.from({ length: 41 }, (_, k) => { const q = line.getPointAtLength((len * k) / 40); return new DOMPoint(q.x, q.y).matrixTransform(m); });
    const ends = nodes.filter((n) => inside(pts[0], n.box, 18) || inside(pts[40], n.box, 18));
    const crossed = nodes.filter((n) => !ends.includes(n) && pts.slice(1, -1).some((pt) => inside(pt, n.box, -4)));
    for (const n of crossed) out.push(`arrow ${line.parentNode.getAttribute("data-id")} passes behind node "${n.id}"`);
  }
  const cap = fig.querySelector(".dg-cap.callout");
  if (cap && !cap.hidden) { const cb = shrink(cap.getBoundingClientRect(), 1); for (const n of nodes) if (n.on && hit(cb, n.box)) out.push(`the step callout covers node "${n.id}"`); }
  return out;
}

fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
let problems = 0;
// A page with translations has a language picker; every language is measured, because translated labels change length.
const langs = await (async () => {
  const p = await browser.newPage();
  await p.goto(pathToFileURL(page).href);
  const codes = await p.$$eval(".lang-pick option", (o) => o.map((x) => x.value));
  await p.close();
  return codes.length > 1 ? codes : [null];
})();
for (const code of langs) for (const [label, width] of [["wide", 1100], ["phone", 390]]) {
  const pre = code ? `${code}-` : "", at = code ? ` [${code}]` : "";
  const p = await browser.newPage({ viewport: { width, height: 900 } });
  const errs = [];
  p.on("pageerror", (e) => errs.push(String(e)));
  p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  await p.goto(pathToFileURL(page).href + (code && code !== langs[0] ? `?lang=${code}` : ""));
  await p.waitForTimeout(400);
  const n = await p.locator(".dg").count();
  for (let i = 0; i < n; i++) {
    const dg = p.locator(".dg").nth(i);
    await dg.scrollIntoViewIfNeeded();
    const seen = new Set();
    const trace = (await dg.getAttribute("data-type")) === "trace";
    const shot = async (tag) => {
      await p.waitForTimeout(trace ? 3500 : 1000); // a trace step animates input, then work, then output
      if (trace && await dg.evaluate((f) => f.scrollWidth > f.clientWidth + 1)) { problems++; console.log(`WARN   diagram ${i + 1}${at} at ${width}px (${tag}): wider than its frame`); }
      await dg.screenshot({ path: path.join(out, `${pre}d${i + 1}-${label}-${tag}.png`) });
      for (const msg of await dg.evaluate(collisions)) if (!seen.has(msg)) { seen.add(msg); problems++; console.log(`WARN   diagram ${i + 1}${at} at ${width}px (${tag}): ${msg}`); }
    };
    await shot("whole");
    // Stable class hooks, not button text: the label changes with meta.language and meta.labels.
    // A flow or sequence has a Next button; a compare or strip has one tab button per state.
    const next = dg.locator(".dg-primary").first();
    const tabs = dg.locator(".dg-seg button");
    let taken = 0;
    if (trace) {
      const nt = Math.max(1, await tabs.count());
      for (let t = 0; t < nt; t++) {
        if (await tabs.count()) await tabs.nth(t).click();
        await shot(`state${t + 1}-step1`); taken++;
        for (let k = 2; k < 30 && (await next.isEnabled()); k++) { await next.click(); await shot(`state${t + 1}-step${k}`); taken++; }
      }
    } else if (await next.count()) {
      for (let k = 1; k < 12 && (await next.isEnabled()); k++) { await next.click(); await shot(`step${k}`); taken++; }
    } else {
      const nt = await tabs.count();
      for (let k = 1; k < nt; k++) { await tabs.nth(k).click(); await shot(`step${k}`); taken++; }
    }
    const listed = await dg.locator(".dg-steps li").count();
    if (listed > 1 && taken < listed - 1) { problems++; console.log(`WARN   diagram ${i + 1}${at} at ${width}px: captured ${taken} step(s) but the page lists ${listed}; the step controls may not have been found`); }
    const over = await dg.evaluate((el) => el.scrollWidth > el.clientWidth + 2);
    if (over) { problems++; console.log(`WARN   diagram ${i + 1}${at} at ${width}px overflows horizontally`); }
  }
  if (errs.length) { problems++; console.log(`ERROR  console errors${at} at ${width}px:\n  ${errs.join("\n  ")}`); }
  console.log(`OK     ${label}${at} (${width}px): ${n} diagram(s)`);
  await p.close();
}
await browser.close();
console.log(`${problems ? "WARN" : "OK  "}   snapshots in ${out}${problems ? `; ${problems} problem(s) above` : ""}`);
