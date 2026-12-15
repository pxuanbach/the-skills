#!/usr/bin/env node
// Proof snapshots for the diagrams on a built page (the "look at it" step).
//
//   node snapshot.mjs <page.html> [outDir]
//
// For every diagram on the page it steps through each frame at a laptop width (1100 px)
// and a phone width (390 px), saves one PNG per frame, and reports console errors and
// horizontal overflow. Open the PNGs and check them against the list in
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

fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
let problems = 0;
for (const [label, width] of [["wide", 1100], ["phone", 390]]) {
  const p = await browser.newPage({ viewport: { width, height: 900 } });
  const errs = [];
  p.on("pageerror", (e) => errs.push(String(e)));
  p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  await p.goto(pathToFileURL(page).href);
  await p.waitForTimeout(400);
  const n = await p.locator(".dg").count();
  for (let i = 0; i < n; i++) {
    const dg = p.locator(".dg").nth(i);
    await dg.scrollIntoViewIfNeeded();
    const shot = async (tag) => { await p.waitForTimeout(1000); await dg.screenshot({ path: path.join(out, `d${i + 1}-${label}-${tag}.png`) }); };
    await shot("whole");
    // Stable class hooks, not button text: the label changes with meta.language and meta.labels.
    // A flow or sequence has a Next button; a compare or strip has one tab button per state.
    const next = dg.locator(".dg-primary").first();
    const tabs = dg.locator(".dg-seg button");
    let taken = 0;
    if (await next.count()) {
      for (let k = 1; k < 12 && (await next.isEnabled()); k++) { await next.click(); await shot(`step${k}`); taken++; }
    } else {
      const nt = await tabs.count();
      for (let k = 1; k < nt; k++) { await tabs.nth(k).click(); await shot(`step${k}`); taken++; }
    }
    const listed = await dg.locator(".dg-steps li").count();
    if (listed > 1 && taken < listed - 1) { problems++; console.log(`WARN   diagram ${i + 1} at ${width}px: captured ${taken} step(s) but the page lists ${listed}; the step controls may not have been found`); }
    const over = await dg.evaluate((el) => el.scrollWidth > el.clientWidth + 2);
    if (over) { problems++; console.log(`WARN   diagram ${i + 1} at ${width}px overflows horizontally`); }
  }
  if (errs.length) { problems++; console.log(`ERROR  console errors at ${width}px:\n  ${errs.join("\n  ")}`); }
  console.log(`OK     ${label} (${width}px): ${n} diagram(s)`);
  await p.close();
}
await browser.close();
console.log(`${problems ? "WARN" : "OK  "}   snapshots in ${out}${problems ? `; ${problems} problem(s) above` : ""}`);
