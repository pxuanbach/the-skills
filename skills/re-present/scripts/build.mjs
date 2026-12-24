#!/usr/bin/env node
// Build a re-present HTML page from its JSON, and check it against the original text.
//
//   node build.mjs <page.json> <out.html> [--source <original-text.md|txt>] [--glossary <file>] [--no-glossary]
//   node build.mjs <page.json> --skeleton <lang>     print the translation to fill in for <lang> (see Languages below)
// - Inlines "source": { "include": "<file>" } written by split-source.mjs.
// - Reads the shared glossary assets/glossary.md (a Markdown table: Term | Definition | Sources) and adds
//   the entries this page uses to its glossary. The page's own entries win. --glossary <file> reads another
//   file in the same format instead; --no-glossary skips it.
// - Validates the JSON shape (references/data-schema.md) and the tier caps.
// - Requires meta.audit (the recorded claim audit: claims checked, claims changed) and refuses to build without it.
// - Checks that every ref ("s3", "tbl1", ...) points at a real source section or table.
// - With --source: warns when a number quoted in tiers 1-2 does not appear in the
//   original text (a likely invented or mis-copied number).
// - Languages: --skeleton prints, for a page, the fields a translation may hold (same shape, the page's own text as values),
//   so the translator only replaces the values. meta.language is the page's own language; "translations": { "vi": {...} } holds the same page's
//   text in other languages (each value is an object, or { "include": "<file>" } relative to the page JSON).
//   Every language is merged onto the page and checked like the page itself (numbers against the source,
//   abbreviations against the glossary), and fields with no translation are reported.
// - Injects the JSON into assets/template.html and writes a single self-contained file.
// Exit code 1 on errors (page not written); warnings never block the build.

import { createRequire } from "node:module";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, resolve, join, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const flagVals = (name) => args.flatMap((a, i) => (a === name && args[i + 1] ? [args[i + 1]] : []));
const sourcePath = flagVals("--source")[0] ?? null;
const glossaryArg = flagVals("--glossary")[0] ?? null;
const skeletonLang = flagVals("--skeleton")[0] ?? null;
const [jsonPath, outPath] = args.filter((a, i) => !a.startsWith("--") && !["--source", "--glossary", "--skeleton"].includes(args[i - 1]));

if (!jsonPath || (!outPath && !skeletonLang)) {
  console.error("usage: node build.mjs <page.json> <out.html> [--source <original-text>] [--glossary <file>] [--no-glossary]\n       node build.mjs <page.json> --skeleton <lang>");
  process.exit(2);
}

const ERRORS = [];
const WARNS = [];
// Messages about a translation carry its language code: "[vi] ...".
const scoped = (list, tag) => ({ push: (m) => list.push(tag ? `[${tag}] ${m}` : m) });
const arr = (v) => (Array.isArray(v) ? v : []);
const dirOfJson = dirname(resolve(jsonPath));
const fromJson = (p) => (isAbsolute(p) ? p : join(dirOfJson, p));

let data;
try {
  data = JSON.parse(readFileSync(jsonPath, "utf8"));
} catch (e) {
  console.error(`ERROR  ${jsonPath} is not valid JSON: ${e.message}`);
  process.exit(1);
}

// "source": { "include": "x.source.json" } pulls in sections and tables written by split-source.mjs.
if (data.source?.include) {
  const p = fromJson(data.source.include);
  try {
    const inc = JSON.parse(readFileSync(p, "utf8"));
    data.source = { sections: [...(inc.sections || []), ...(data.source.sections || [])], tables: [...(inc.tables || []), ...(data.source.tables || [])] };
  } catch (e) {
    console.error(`ERROR  cannot read source.include ${p}: ${e.message}`);
    process.exit(1);
  }
}

// ---- the template: also tells which languages have built-in labels ----
const template = readFileSync(join(here, "..", "assets", "template.html"), "utf8");
const BUILTIN_LABELS = new Set([...template.matchAll(/\r?\n {4}([a-z]{2}): \{\r?\n {6}depth:/g)].map((m) => m[1]));

// ---- languages: the page's own language plus the translations ----
const primary = String(data.meta?.language || "en");
const langOf = (code) => String(code).slice(0, 2).toLowerCase();
const translations = {};
if (data.translations != null) {
  if (typeof data.translations !== "object" || Array.isArray(data.translations)) ERRORS.push('"translations" must be an object keyed by language code, for example { "vi": { ... } }');
  else for (const [code, v] of Object.entries(data.translations)) {
    if (!/^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(code)) { ERRORS.push(`translations: "${code}" is not a language code (use en, vi, ja, pt-BR)`); continue; }
    if (code === primary) { ERRORS.push(`translations."${code}" is the page's own language (meta.language); its text is already in the page fields`); continue; }
    let tr = v;
    if (v && typeof v === "object" && typeof v.include === "string") {
      const p = fromJson(v.include);
      try { tr = JSON.parse(readFileSync(p, "utf8")); } catch (e) { ERRORS.push(`translations."${code}": cannot read include ${p}: ${e.message}`); continue; }
    }
    if (!tr || typeof tr !== "object" || Array.isArray(tr)) { ERRORS.push(`translations."${code}" must be an object with the translated fields`); continue; }
    translations[code] = tr;
  }
}
delete data.translations;

// Which fields a translation may replace. Everything else (ids, refs, kinds, numbers, the source) comes from the page.
// The template carries the same rules (mergeLang); change both together.
const TEXT_KEYS = new Set(["inLabel", "outLabel", "title", "subtitle", "tldr", "text", "label", "sub", "note", "caption", "body", "so_what", "next", "summary", "name", "unit", "value", "date", "lead", "role", "translation", "thresholdLabel", "pass", "fail", "derivation", "x", "labelHeader", "valueHeader", "xLabel", "highlight"]);
const SKIP_KEYS = new Set(["refs", "rows", "level", "source", "translations", "audit", "labels", "glossary", "glossaryExclude"]);
const NO_REPORT = new Set(["value", "unit", "name"]); // often the same in every language, so a missing one is not reported
function textKey(key, parent, path) {
  if (/^meta\.source\.[^.]+$/.test(path)) return key === "kind" || key === "date";
  if (key === "highlight") return !!parent && parent.type === "bar";            // bar chart: labels; compare state: node ids
  if (key === "text" && /(^|\.)segments\[\d+\]\.text$/.test(path)) return false; // a strip segment quotes the source
  return TEXT_KEYS.has(key);
}
// A tier 3 table is the page's own table, so its text cells can be translated (a source table is verbatim and stays as is).
const isGroupRows = (key, path) => key === "rows" && /^groups\[\d+\]\.table\.rows$/.test(path);
const tcell = (c, t) => (typeof c === "string" && typeof t === "string" && t.trim() ? t : c);
const skipped = (key, path) => SKIP_KEYS.has(key) && path !== "meta.source"; // meta.source is not the page's source tier
const join2 = (p, k) => (p ? `${p}.${k}` : k);
// Returns the page with the translation laid over it, and fills ctx { missing, ignored, errors }.
function mergeLang(base, tr, path, key, parent, ctx) {
  const isText = textKey(key, parent, path);
  if (typeof base === "string") {
    if (!isText) { if (tr != null && tr !== base) ctx.ignored.push(path); return base; }
    if (typeof tr === "string" && tr.trim()) return tr;
    if (tr != null && typeof tr !== "string") ctx.errors.push(`${path} must be a string`);
    else if (!NO_REPORT.has(key) && (base.match(/\p{L}/gu) || []).length >= 5) ctx.missing.push([path, base]);
    return base;
  }
  if (Array.isArray(base)) {
    if (base.every((x) => typeof x === "string")) {
      if (!isText) return base;
      if (tr == null) { if (base.join(" ").match(/\p{L}/gu)?.length >= 5) ctx.missing.push([path, base.join(", ")]); return base; }
      if (!Array.isArray(tr) || !tr.every((x) => typeof x === "string")) { ctx.errors.push(`${path} must be a list of strings`); return base; }
      if (key === "x" && tr.length !== base.length) { ctx.errors.push(`${path} has ${tr.length} labels, the page has ${base.length}`); return base; }
      return tr;
    }
    if (isGroupRows(key, path)) {
      if (tr == null) return base;
      if (!Array.isArray(tr) || tr.length !== base.length) { ctx.errors.push(`${path} must have ${base.length} rows, like the page`); return base; }
      return base.map((row, i) => {
        const t = tr[i];
        if (Array.isArray(row)) { if (!Array.isArray(t) || t.length !== row.length) { ctx.errors.push(`${path}[${i}] must have ${row.length} cells, like the page`); return row; } return row.map((c, j) => tcell(c, t[j])); }
        return Object.fromEntries(Object.entries(row).map(([k, c]) => [k, tcell(c, t?.[k])]));
      });
    }
    if (skipped(key, path)) return base;
    if (tr != null && !Array.isArray(tr)) { ctx.errors.push(`${path} must be a list`); return base; }
    if (tr != null && tr.length !== base.length) { ctx.errors.push(`${path} has ${tr.length} entries, the page has ${base.length}; keep the same entries in the same order`); return base; }
    return base.map((b, i) => mergeLang(b, tr == null ? undefined : tr[i], `${path}[${i}]`, key, parent, ctx));
  }
  if (base && typeof base === "object") {
    if (skipped(key, path)) return base;
    if (tr != null && (typeof tr !== "object" || Array.isArray(tr))) { ctx.errors.push(`${path} must be an object`); tr = undefined; }
    const out = {};
    for (const k of Object.keys(base)) out[k] = mergeLang(base[k], tr == null ? undefined : tr[k], join2(path, k), k, base, ctx);
    // A strip segment may gain a "translation" line under its quoted text.
    if (tr && typeof tr.translation === "string" && tr.translation.trim() && !("translation" in base) && /\.segments\[\d+\]$/.test(path)) out.translation = tr.translation;
    return out;
  }
  if (tr != null && tr !== base) ctx.ignored.push(path);
  return base;
}
// The fields a translation may hold, in the page's shape, with the page's own text as values. Arrays keep their length
// (an entry with nothing to translate is {}), because a translation is laid over the page by position.
function skeleton(base, path, key, parent) {
  const isText = textKey(key, parent, path);
  if (typeof base === "string") return isText ? base : undefined;
  if (Array.isArray(base)) {
    if (base.every((x) => typeof x === "string")) return isText ? base : undefined;
    if (isGroupRows(key, path)) return base;
    if (SKIP_KEYS.has(key)) return undefined;
    const out = base.map((b, i) => skeleton(b, `${path}[${i}]`, key, parent));
    return out.every((x) => x === undefined) ? undefined : out.map((x) => x ?? {});
  }
  if (base && typeof base === "object") {
    if (skipped(key, path)) return undefined;
    const out = {};
    for (const k of Object.keys(base)) { const v = skeleton(base[k], join2(path, k), k, base); if (v !== undefined) out[k] = v; }
    if (/\.segments\[\d+\]$/.test(path) && typeof base.text === "string") out.translation = base.translation ?? base.text; // a line under the quoted text
    return Object.keys(out).length ? out : undefined;
  }
  return undefined;
}
function resolveLang(base, tr, code, ctx) {
  const out = mergeLang(base, tr, "", "", null, ctx);
  if (Array.isArray(tr.glossary)) out.glossary = tr.glossary;
  else if (tr.glossary != null) ctx.errors.push("glossary must be a list of { term, definition, ... }");
  out.meta = { ...out.meta, language: code };
  delete out.meta.labels;
  if (tr.meta?.labels && typeof tr.meta.labels === "object") out.meta.labels = tr.meta.labels;
  return out;
}

// ---- shared glossary (assets/glossary.md): pull in the entries this page actually uses ----
// Format: "| **Term** | Definition | [label](url)<br>[label](url) |". "MCP (Model Context Protocol)" becomes term MCP, full form in brackets.
function parseGlossary(md) {
  const credit = (md.match(/Download from:\s*([^(\n]+?)\s*\((https?:[^)\s]+)\)/) || []).slice(1);
  const terms = [];
  for (const line of md.split(/\r?\n/)) {
    const m = line.match(/^\|\s*\*\*(.+?)\*\*\s*\|\s*(.*?)\s*\|\s*(.*?)\s*\|\s*$/);
    if (!m) continue;
    let term = m[1].trim(), full;
    const paren = term.match(/^(.+?)\s*\((.+)\)$/);
    if (paren) { term = paren[1]; full = paren[2]; }
    const sources = [...m[3].matchAll(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g)].map((x) => ({ label: x[1], url: x[2] }));
    terms.push({ term, ...(full ? { full, aliases: [full] } : {}), definition: m[2].replace(/<br>/g, " "), ...(sources.length ? { sources } : {}) });
  }
  return { terms, credit: credit.length ? { name: credit[0].trim(), url: credit[1] } : null };
}
let shared = null; // { terms, credit, from }
if (!args.includes("--no-glossary")) {
  const src = glossaryArg || join(here, "..", "assets", "glossary.md");
  if (existsSync(src)) shared = { ...parseGlossary(readFileSync(src, "utf8")), from: src };
  else if (glossaryArg) { console.error(`ERROR  --glossary file not found: ${src}`); process.exit(1); }
}
// Adds the shared glossary's entries that d's text uses. Returns how many were added.
function pullGlossary(d, tag) {
  if (!shared) return 0;
  const warns = scoped(WARNS, tag);
  const { terms, credit, from } = shared;
  const pageText = JSON.stringify({ ...d, glossary: undefined });
  const have = new Set(arr(d.glossary).flatMap((g) => [g?.term, ...arr(g?.aliases)]).filter(Boolean).map((x) => x.toLowerCase()));
  const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  // A one-word entry ("Turn", "Rules", "Session") is also an everyday word, so it must match its exact case.
  const used = (n) => new RegExp(`(?<![\\p{L}\\p{N}])${esc(n)}s?(?![\\p{L}\\p{N}])`, n === n.toUpperCase() || !/\s/.test(n) ? "u" : "iu").test(pageText);
  const exclude = new Set(arr(d.meta?.glossaryExclude).map((x) => String(x).toLowerCase()));
  let added = 0;
  for (const g of terms) {
    const ns = [g.term, ...arr(g.aliases)];
    if (!g.definition || ns.some((n) => have.has(n.toLowerCase()) || exclude.has(n.toLowerCase())) || !ns.some(used)) continue;
    d.glossary = [...arr(d.glossary), { ...g, from: credit?.name || "glossary" }]; ns.forEach((n) => have.add(n.toLowerCase())); added++;
  }
  // The shared glossary is in English. On a page in another language, the agent translates what was pulled in:
  // an entry whose definition is still the shared one is untranslated.
  const lang = langOf(d.meta?.language || "en");
  if (lang !== "en") {
    const english = new Map(terms.map((g) => [g.term, g.definition]));
    const left = arr(d.glossary).filter((g) => g?.from && english.get(g.term) === g.definition);
    if (left.length)
      warns.push(`${left.length} glossary term(s) are still the English definitions from ${from}: ${left.map((g) => g.term).join(", ")}. Copy each into ${tag ? `translations."${tag}".glossary` : 'the page\'s "glossary"'} with "definition" translated into "${lang}", keeping "term", "full", "sources", and "from": "${left[0].from}"`);
  }
  return added;
}

// ---- checks that do not depend on the language: shape, refs, diagrams, charts, coverage ----
const KINDS = ["fact", "inference", "assumption"];
const CONF = ["high", "medium", "low"];
// Math is $...$ or \[...\]. Group 1 is text to leave alone (code, escaped dollar). Same pattern as in assets/template.html.
const MATH_RE = /(```[\s\S]*?```|`[^`\n]*`|\\\$)|\\\[([\s\S]+?)\\\]|\$(?![\s$])((?:\\.|[^$\\\n])*?(?:\\.|[^\s$\\]))\$(?!\d)/g;
const stripMath = (t) => t.replace(MATH_RE, (all, skip) => (skip ? all : " "));
function diagramsOf(d) {
  return [["diagram", d.diagram], ...arr(d.insights).map((it, i) => [`insights[${i}].diagram`, it.diagram]), ...arr(d.groups).map((g, i) => [`groups[${i}].diagram`, g.diagram])].filter(([, x]) => x);
}
// The visible text of diagrams, for the number and abbreviation checks.
const levelText = (st) => Object.values(st?.level && typeof st.level === "object" ? st.level : {}).map((v) => v?.text);
const diagramText = (dg) => [dg.title, dg.caption, dg.note, ...arr(dg.steps).flatMap(levelText), ...arr(dg.states).flatMap(levelText), ...arr(dg.nodes).flatMap((n) => [n.label, n.sub]), ...arr(dg.edges).map((e) => e.label), ...arr(dg.steps).map((x) => x.caption),
  ...arr(dg.actors).map((a) => a.label), ...arr(dg.messages).flatMap((m) => [m.label, m.note]), ...arr(dg.states).flatMap((st) => [st.label, st.caption, ...arr(st.edges).map((e) => e.label)]),
  dg.inLabel, dg.outLabel, ...arr(dg.states).flatMap((st) => arr(st.steps).flatMap((x) => [x.label, x.caption, ...[...arr(x.input), ...arr(x.output)].flatMap((it) => [it.label, it.text])])),
  dg.lead, ...arr(dg.segments).flatMap((x) => [x.role, x.text, x.translation]), dg.meter?.label, dg.meter?.thresholdLabel, dg.meter?.pass, dg.meter?.fail].filter(Boolean).join("\n");

function checkStructure(data) {
  const errors = scoped(ERRORS, ""), warns = scoped(WARNS, "");
  // ---- shape ----
  if (!data.meta?.title) errors.push("meta.title is required");

  // ---- claim audit (SKILL.md step 4): mandatory, recorded in meta.audit ----
  {
    const a = data.meta?.audit;
    const hint = 'Audit every claim against its refs (SKILL.md, step 4), then record it: "meta": { "audit": { "claims": <n audited>, "changed": <n fixed> } }';
    if (!a || typeof a !== "object") errors.push(`meta.audit is required: the claim audit has not been recorded. ${hint}`);
    else {
      const isCount = (v) => Number.isInteger(v) && v >= 0;
      if (!isCount(a.claims) || a.claims < 1) errors.push(`meta.audit.claims must be a whole number of 1 or more (claims audited). ${hint}`);
      if (!isCount(a.changed)) errors.push("meta.audit.changed must be a whole number of 0 or more (claims you fixed during the audit)");
      // Floor: the tldr, every finding and insight, and every tier 3 item and example is a claim. A smaller count means some were skipped.
      const nItems = arr(data.groups).reduce((n, g) => n + arr(g.items).length, 0);
      const nExamples = arr(data.groups).reduce((n, g) => n + arr(g.examples).length, 0);
      const floor = 1 + arr(data.findings).length + arr(data.insights).length + nItems + nExamples;
      if (isCount(a.claims) && a.claims < floor) errors.push(`meta.audit.claims is ${a.claims} but the page has at least ${floor} claims (tldr, ${arr(data.findings).length} finding(s), ${arr(data.insights).length} insight(s), ${nItems} tier 3 item(s), ${nExamples} tier 3 example(s)); audit them all and update the count`);
      if (isCount(a.claims) && isCount(a.changed) && a.changed > a.claims) errors.push("meta.audit.changed cannot exceed meta.audit.claims");
      if (a.note != null && typeof a.note !== "string") errors.push("meta.audit.note must be a string");
    }
  }
  if (!data.tldr) errors.push("tldr is required (the 1-3 sentence answer)");
  if (!data.source || (!arr(data.source.sections).length && !arr(data.source.tables).length))
    errors.push("source.sections or source.tables is required: tier 4 must keep the original content");

  if (arr(data.stats).length > 4) warns.push(`stats has ${data.stats.length} entries; only the first 4 are shown`);
  if (arr(data.findings).length > 5) warns.push(`findings has ${data.findings.length} entries; only the first 5 are shown`);
  if (arr(data.insights).length > 7) warns.push(`insights has ${data.insights.length} entries; more than 7 stops being a summary`);

  const ids = new Set();
  for (const s of arr(data.source?.sections)) {
    if (!s.id) errors.push(`source section "${s.title}" has no id`);
    else if (ids.has(s.id)) errors.push(`duplicate source id "${s.id}"`);
    ids.add(s.id);
  }
  for (const t of arr(data.source?.tables)) {
    if (!t.id) errors.push(`source table "${t.title}" has no id`);
    else if (ids.has(t.id)) errors.push(`duplicate source id "${t.id}"`);
    ids.add(t.id);
    const n = arr(t.columns).length;
    arr(t.rows).forEach((r, i) => {
      if (Array.isArray(r) && r.length !== n) errors.push(`table ${t.id} row ${i + 1} has ${r.length} cells, expected ${n}`);
    });
  }

  // ---- refs, kinds, confidence ----
  function checkRefs(where, refs) {
    for (const r of arr(refs)) {
      const id = typeof r === "string" ? r : r?.id;
      if (!ids.has(id)) errors.push(`${where}: ref "${id}" does not match any source section or table id`);
    }
  }
  function checkKind(where, k, required) {
    if (k == null) { if (required) warns.push(`${where}: no kind; defaults apply (fact in tier 1, inference in tier 2)`); return; }
    if (!KINDS.includes(k)) errors.push(`${where}: kind "${k}" must be one of ${KINDS.join(", ")}`);
  }
  function checkChart(where, c) {
    if (!c) return;
    const types = ["bar", "share", "line", "timeline"];
    if (!types.includes(c.type)) return errors.push(`${where}: chart.type must be one of ${types.join(", ")}`);
    if ((c.type === "bar" || c.type === "share") && !arr(c.data).every((d) => typeof d.value === "number"))
      errors.push(`${where}: every chart.data[].value must be a number`);
    if (c.type === "bar" && arr(c.data).length < 2) warns.push(`${where}: a bar chart with fewer than 2 bars should be a stat instead`);
    if (c.type === "share" && arr(c.data).length > 5) warns.push(`${where}: share chart has ${c.data.length} parts; the smallest are folded into "Other"`);
    if (c.type === "line") {
      if (arr(c.series).length > 3) warns.push(`${where}: line chart shows at most 3 series`);
      arr(c.series).forEach((s) => { if (arr(s.values).length !== arr(c.x).length) errors.push(`${where}: series "${s.name}" length differs from x`); });
    }
    if (c.type === "timeline") arr(c.events).forEach((e, j) => checkRefs(`${where} events[${j}]`, e.refs));
  }
  arr(data.stats).forEach((s, i) => checkRefs(`stats[${i}]`, s.refs));
  arr(data.findings).forEach((f, i) => {
    checkKind(`findings[${i}]`, f.kind, true);
    checkRefs(`findings[${i}]`, f.refs);
    if ((f.kind ?? "fact") === "fact" && !arr(f.refs).length) warns.push(`findings[${i}] is a fact with no refs; link it to the source`);
  });
  arr(data.insights).forEach((it, i) => {
    const w = `insights[${i}] "${it.title ?? ""}"`;
    checkKind(w, it.kind, false);
    if (it.confidence && !CONF.includes(it.confidence)) errors.push(`${w}: confidence must be high, medium or low`);
    if (!it.confidence) warns.push(`${w}: no confidence level`);
    if (!arr(it.evidence).length) warns.push(`${w}: no evidence; an insight without evidence is an opinion`);
    arr(it.evidence).forEach((e, j) => checkRefs(`${w} evidence[${j}]`, e.refs ?? (e.ref ? [e.ref] : [])));
    checkChart(w, it.chart);
  });
  if (arr(data.groups).length && (arr(data.groups).length < 3 || arr(data.groups).length > 7)) warns.push(`groups has ${data.groups.length} entries; tier 3 works best with 3 to 7`);
  arr(data.groups).forEach((g, i) => {
    arr(g.items).forEach((it, j) => {
      const w = `groups[${i}].items[${j}]`;
      checkKind(w, it.kind, false); checkRefs(w, it.refs);
      // A title-less item is a bare paragraph; a title that is a bare term with a one-line text is a glossary entry. Tier 3 answers questions (references/representation-guide.md).
      if (!it.title) warns.push(`${w}: no title; write the answer as a claim ("The quadratic term fixes the fit at large model sizes")`);
      if (!it.text) errors.push(`${w}: text is required`);
    });
    arr(g.examples).forEach((ex, j) => {
      const w = `groups[${i}].examples[${j}]`;
      if (!ex.text) errors.push(`${w}: text is required`);
      checkKind(w, ex.kind, false); checkRefs(w, ex.refs);
      if ((ex.kind ?? "fact") === "fact" && !arr(ex.refs).length) warns.push(`${w} is a fact with no refs; quote it from the source and link it, or set kind "inference" for an example you constructed`);
    });
    checkChart(`groups[${i}]`, g.chart);
  });
  if (arr(data.groups).length && !arr(data.groups).some((g) => arr(g.examples).length))
    warns.push(`tier 3 has no examples. Where the text describes a process, rule, metric, or formula, add a worked example (quoted from the source, or constructed and marked kind "inference")`);
  arr(data.caveats).forEach((c, i) => checkRefs(`caveats[${i}]`, c.refs));

  // ---- diagrams: every id resolves, and the size stays readable ----
  for (const [w, dg] of diagramsOf(data)) {
    const types = ["flow", "sequence", "compare", "strip", "trace"];
    if (!types.includes(dg.type)) { errors.push(`${w}: type must be one of ${types.join(", ")}`); continue; }
    checkKind(w, dg.kind, false); checkRefs(w, dg.refs);
    const eid = (e) => e.id || `${e.from}>${e.to}`;
    if (dg.type === "trace") {
      const at = new Set(arr(dg.nodes).map((n) => n.id));
      if (at.size < 2) errors.push(`${w}: a trace needs at least 2 nodes`);
      if (arr(dg.nodes).some((n) => !n.id || !n.label)) errors.push(`${w}: every node needs id and label`);
      if (!arr(dg.states).length) errors.push(`${w}: a trace needs at least 1 state`);
      arr(dg.states).forEach((st, j) => {
        const sw = `${w}.states[${j}]`;
        if (!st.label) errors.push(`${sw}: label is required`);
        if (!arr(st.steps).length) errors.push(`${sw}: at least 1 step is required`);
        if (arr(st.steps).length > 14) warns.push(`${sw}: ${st.steps.length} steps; past 14 the reader stops pressing Next`);
        arr(st.steps).forEach((x, k) => {
          const xw = `${sw}.steps[${k}]`;
          if (!at.has(x.at)) errors.push(`${xw}.at is not a node id`);
          if (!x.label || !x.caption) errors.push(`${xw}: label and caption are required`);
          checkRefs(xw, x.refs);
          for (const side of ["input", "output"]) {
            if (!arr(x[side]).length) errors.push(`${xw}.${side}: at least 1 item is required`);
            arr(x[side]).forEach((it, n) => {
              if (!it.label || (!it.text && !it.cells)) errors.push(`${xw}.${side}[${n}]: label and either text or cells are required`);
              if (it.cells && !(arr(it.cells).length === 8 && it.cells.every((c) => typeof c === "number" && c >= 0 && c <= 1))) errors.push(`${xw}.${side}[${n}].cells must be 8 numbers from 0 to 1`);
            });
          }
        });
      });
      if (!dg.note) warns.push(`${w}: add a note saying which values in the trace are illustrations (cells, example text)`);
      continue;
    }
    if (dg.type === "sequence") {
      const actors = new Set(arr(dg.actors).map((a) => a.id));
      if (actors.size < 2) errors.push(`${w}: a sequence needs at least 2 actors`);
      if (actors.size > 5) warns.push(`${w}: ${actors.size} actors; more than 5 gets too narrow to read`);
      arr(dg.messages).forEach((m, j) => { if (m.style && m.style !== "dashed") errors.push(`${w}.messages[${j}].style must be "dashed" (a reply or async message)`); for (const k of ["from", "to"]) if (!actors.has(m[k])) errors.push(`${w}.messages[${j}].${k} "${m[k]}" is not an actor id`); checkRefs(`${w}.messages[${j}]`, m.refs); });
      if (arr(dg.messages).length > 8) warns.push(`${w}: ${dg.messages.length} messages; keep a sequence to 8 or split it`);
      continue;
    }
    if (dg.type === "strip") {
      const segs = new Set(arr(dg.segments).map((x) => x.id));
      if (segs.size < 2) errors.push(`${w}: a strip needs at least 2 segments`);
      if (arr(dg.segments).some((x) => !x.id || !x.text)) errors.push(`${w}: every segment needs id and text`);
      if (arr(dg.states).length < 2) errors.push(`${w}: a strip needs at least 2 states`);
      arr(dg.states).forEach((st, j) => {
        if (!st.label) errors.push(`${w}.states[${j}]: label is required`);
        for (const [k, v] of Object.entries(st.weights || {})) { if (!segs.has(k)) errors.push(`${w}.states[${j}].weights: "${k}" is not a segment id`); if (typeof v !== "number" || v < 0 || v > 1) errors.push(`${w}.states[${j}].weights.${k} must be a number from 0 to 1`); }
        if (dg.meter && (typeof st.meter !== "number" || st.meter < 0 || st.meter > 1)) errors.push(`${w}.states[${j}].meter must be a number from 0 to 1 when the diagram has a meter`);
        checkRefs(`${w}.states[${j}]`, st.refs);
      });
      if (!dg.note) warns.push(`${w}: a strip shows weights; add a note saying whether they are the author's numbers or a qualitative illustration`);
      continue;
    }
    const nodes = arr(dg.nodes), nodeIds = new Set();
    nodes.forEach((n, j) => { if (n.shape && !["pill", "store", "external"].includes(n.shape)) errors.push(`${w}.nodes[${j}]: shape must be pill, store, or external`); if (!n.id || !n.label) errors.push(`${w}.nodes[${j}]: id and label are required`); if (nodeIds.has(n.id)) errors.push(`${w}: node id "${n.id}" is used twice`); nodeIds.add(n.id); });
    if (nodes.length > 9) warns.push(`${w}: ${nodes.length} nodes; above 9 a diagram stops being readable, so split it or merge steps`);
    const cols = new Set(nodes.map((n, j) => n.col ?? j));
    arr(dg.lanes).forEach((ln, j) => { if (!ln.label) errors.push(`${w}.lanes[${j}]: label is required`); if (!Number.isInteger(ln.from) || (ln.to != null && (!Number.isInteger(ln.to) || ln.to < ln.from))) errors.push(`${w}.lanes[${j}]: from (and to) must be layer numbers, with to >= from`); });
    if (cols.size > 5) warns.push(`${w}: ${cols.size} columns; above 5 the text shrinks on a laptop. Merge nodes or wrap into rows`);
    const edgeList = dg.type === "compare" ? arr(dg.states).flatMap((st) => arr(st.edges)) : arr(dg.edges);
    edgeList.forEach((e) => { for (const k of ["from", "to"]) if (!nodeIds.has(e[k])) errors.push(`${w}: edge ${eid(e)}: ${k} "${e[k]}" is not a node id`); });
    const known = new Set([...nodeIds, ...edgeList.map(eid)]);
    edgeList.forEach((e) => { if (e.blocked != null && typeof e.blocked !== "boolean") errors.push(`${w}: edge ${eid(e)}: blocked must be true or false`); });
    if (dg.type === "compare") { const b = {}; edgeList.forEach((e) => { const k = eid(e); if (k in b && b[k] !== !!e.blocked) errors.push(`${w}: edge ${k} is blocked in one state and not in another; give the blocked route its own id`); b[k] = !!e.blocked; }); }
    const uniqueEdges = new Set(edgeList.map(eid));
    if (uniqueEdges.size > 12) warns.push(`${w}: ${uniqueEdges.size} edges; above 12 the arrows stop being traceable, so split it into an overview and a detail diagram`);
    const colOf = Object.fromEntries(nodes.map((n, j) => [n.id, n.col ?? j]));
    edgeList.forEach((e) => { if (colOf[e.to] < colOf[e.from] && !e.label) warns.push(`${w}: edge ${eid(e)} goes back to an earlier column (a loop or retry) with no label; say what goes round ("retry", "next order")`); });
    // level: { nodeId: 0..1 } on a flow step or compare state draws a gauge in that node
    const frameList = dg.type === "flow" ? arr(dg.steps).map((st, j) => [`${w}.steps[${j}]`, st]) : arr(dg.states).map((st, j) => [`${w}.states[${j}]`, st]);
    let leveled = 0;
    for (const [fw, st] of frameList) {
      if (st.level == null) continue;
      if (typeof st.level !== "object" || Array.isArray(st.level)) { errors.push(`${fw}.level must be an object { nodeId: 0..1 }`); continue; }
      for (const [k, v] of Object.entries(st.level)) {
        leveled++;
        if (!nodeIds.has(k)) errors.push(`${fw}.level: "${k}" is not a node id`);
        const num = typeof v === "number" ? v : v?.value;
        if (typeof num !== "number" || num < 0 || num > 1) errors.push(`${fw}.level.${k} must be a number from 0 to 1, or { value: 0..1, text }`);
        if (v && typeof v === "object" && v.text != null && (typeof v.text !== "string" || v.text.length > 8)) errors.push(`${fw}.level.${k}.text must be a short string (8 characters at most, e.g. "10/10")`);
      }
    }
    if (leveled && !dg.note) warns.push(`${w}: gauges (level) are drawn, not printed; add a note saying whether they are the author's numbers or a qualitative illustration`);
    const gaugedNodes = new Set(frameList.flatMap(([, st]) => Object.keys(st.level && typeof st.level === "object" ? st.level : {})));
    if (gaugedNodes.size > 3) warns.push(`${w}: ${gaugedNodes.size} nodes have gauges; more than 3 and the reader cannot tell which one matters`);
    if (dg.type === "flow") {
      arr(dg.steps).forEach((st, j) => { arr(st.pulse).forEach((id) => { if (!nodeIds.has(id)) errors.push(`${w}.steps[${j}].pulse: "${id}" is not a node id`); }); if (arr(st.pulse).length > 2) warns.push(`${w}.steps[${j}]: more than 2 pulses in one step; emphasis only works on one or two parts`); arr(st.show).forEach((id) => { if (!known.has(id)) errors.push(`${w}.steps[${j}].show: "${id}" is not a node or edge id (edges are "from>to" unless they set id)`); }); if (!st.caption) warns.push(`${w}.steps[${j}]: no caption`); checkRefs(`${w}.steps[${j}]`, st.refs); });
      if (arr(dg.steps).length > 8) warns.push(`${w}: ${dg.steps.length} steps; keep it to 8`);
    } else {
      if (arr(dg.states).length < 2) errors.push(`${w}: compare needs at least 2 states`);
      arr(dg.states).forEach((st, j) => { if (!st.label) errors.push(`${w}.states[${j}]: label is required`); arr(st.highlight).forEach((id) => { if (!nodeIds.has(id)) errors.push(`${w}.states[${j}].highlight: "${id}" is not a node id`); }); checkRefs(`${w}.states[${j}]`, st.refs); });
    }
  }

  // ---- tier 4 must be a verbatim copy: every paragraph of every source section should exist in the original ----
  if (sourcePath) {
    const flat = (t) => t.replace(/\s+/g, " ").trim();
    const whole = flat(readFileSync(sourcePath, "utf8"));
    for (const sec of arr(data.source?.sections)) {
      const paras = String(sec.text || "").split(/\n{2,}/).map(flat).filter((x) => x.length > 20);
      const off = paras.filter((x) => !whole.includes(x));
      if (off.length) warns.push(`source section ${sec.id}: ${off.length} of ${paras.length} paragraph(s) are not verbatim in the source (first: "${off[0].slice(0, 70)}...")`);
    }
  }

  // ---- coverage: source sections that no tier 1-3 claim points to ----
  {
    const cited = new Set();
    const walk = (o) => {
      if (Array.isArray(o)) return o.forEach(walk);
      if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) {
        if (k === "refs" || k === "ref") arr(Array.isArray(v) ? v : [v]).forEach((r) => cited.add(typeof r === "string" ? r : r?.id));
        else walk(v);
      }
    };
    walk({ ...data, source: undefined });
    const words = (s) => String(s.text || "").split(/\s+/).filter(Boolean).length;
    // References and acknowledgements are skipped on purpose, so they neither count as gaps nor inflate the total.
    const boiler = /^(\d+\.?\s*)?(references|bibliography|acknowledge?ments?|tài liệu tham khảo|lời cảm ơn)\b/i;
    const secs = arr(data.source?.sections).filter((s) => !boiler.test(String(s.title || "").trim()));
    const total = secs.reduce((n, s) => n + words(s), 0);
    const gaps = secs.filter((s) => !cited.has(s.id)).map((s) => ({ s, w: words(s) })).sort((a, b) => b.w - a.w);
    const lost = gaps.reduce((n, x) => n + x.w, 0);
    if (total && lost / total > 0.25)
      warns.push(`${gaps.length} of ${secs.length} source sections (${lost} of ${total} words, ${Math.round((100 * lost) / total)}%) are cited nowhere in tiers 1-3, so a reader who stops before tier 4 never meets them: ${gaps.slice(0, 8).map((x) => `${x.s.id} "${x.s.title}" (${x.w})`).join(", ")}. Cover what matters in a group, or leave out only references, acknowledgements, and boilerplate`);
  }
}

// ---- checks on the text a reader sees, run once per language: d is the page, or the page with a translation laid over it ----
let numberPool = null;
const norm = (s) => s.replace(/[\s ]/g, "").replace(/,/g, ".").replace(/\.$/, "");
// A number can be written "6.300", "6,300" or "6300", and "1,84" or "1.84": keep every reading.
const forms = (m) => {
  const out = [norm(m)];
  const t = m.replace(/[\s\u00a0]/g, "");
  if (/^\d{1,3}([.,]\d{3})+$/.test(t)) out.push(t.replace(/[.,]/g, ""));
  const v = parseFloat(norm(m)); if (!isNaN(v)) out.push(String(v)); // "0.90" and 0.9 are the same number
  return out;
};
if (sourcePath) {
  const sourceText = readFileSync(sourcePath, "utf8");
  numberPool = new Set((sourceText.match(/\d[\d.,\s\u00a0]*\d|\d/g) || []).flatMap((m) => [...forms(m), ...m.split(/[\s\u00a0]+/).flatMap(forms)]));
}
function checkText(d, tag) {
  const errors = scoped(ERRORS, tag), warns = scoped(WARNS, tag);
  const diagrams = diagramsOf(d);
  // Characters, not words: Vietnamese and similar languages space every syllable, CJK spaces nothing.
  if (d.tldr && d.tldr.length > 450) warns.push(`tldr is ${d.tldr.length} characters (limit 450); it should read in under 20 seconds`);

  // ---- labels: the page's buttons and headings ----
  const lang = langOf(d.meta?.language || "en");
  if (!BUILTIN_LABELS.has(lang) && !(d.meta?.labels && Object.keys(d.meta.labels).length))
    warns.push(`no built-in labels for "${lang}" (built in: ${[...BUILTIN_LABELS].join(", ")}); the page's buttons and headings stay English. Add ${tag ? `translations."${tag}".meta.labels` : "meta.labels"} (references/data-schema.md, meta)`);

  // ---- bar chart highlights are labels, so a translated label must be translated in highlight too ----
  const charts = [...arr(d.insights).map((it, i) => [`insights[${i}]`, it.chart]), ...arr(d.groups).map((g, i) => [`groups[${i}]`, g.chart])];
  for (const [w, c] of charts) if (c?.type === "bar") {
    const labels = new Set(arr(c.data).map((x) => x.label));
    for (const hl of arr(c.highlight)) if (!labels.has(hl)) (tag ? errors : warns).push(`${w}.chart.highlight: "${hl}" is not a label in data; it dims every bar`);
  }

  // ---- glossary: well-formed entries, and every abbreviation a reader meets in tiers 1-3 is explained ----
  {
    const seen = new Set();
    arr(d.glossary).forEach((g, i) => {
      if (!g?.term || !g?.definition) return errors.push(`glossary[${i}]: term and definition are both required`);
      if (seen.has(g.term)) warns.push(`glossary: "${g.term}" is listed twice`);
      seen.add(g.term);
    });
    // A multi-word entry ("NVIDIA RTX 3090") also covers the abbreviations inside it.
    const known = new Set(arr(d.glossary).flatMap((g) => [g?.term, ...arr(g?.aliases)]).filter(Boolean).flatMap((n) => [n, ...String(n).split(/[\s/-]+/)]));
    const visible = [d.tldr, d.decision?.text, ...arr(d.stats).flatMap((s) => [s.label, s.note]), ...arr(d.findings).map((f) => f.text),
      ...arr(d.insights).flatMap((it) => [it.title, it.body, it.so_what, it.next, ...arr(it.evidence).map((e) => e.text)]),
      ...arr(d.groups).flatMap((g) => [g.title, g.summary, ...arr(g.items).flatMap((it) => [it.title, it.text])]),
      ...arr(d.caveats).map((c) => c.text), ...diagrams.map(([, dg]) => diagramText(dg))].filter(Boolean).map((t) => stripMath(String(t))).join("\n");
    const acronyms = new Set();
    for (const m of visible.matchAll(/(?<![\p{L}\p{N}_`])[A-Z][A-Z0-9]*[A-Z][A-Z0-9]*(?:s)?(?![\p{L}\p{N}_])/gu)) {
      const a = m[0].replace(/(?<=[A-Z0-9])s$/, "");
      if (!known.has(a) && !known.has(m[0])) acronyms.add(a);
    }
    if (acronyms.size) warns.push(`${acronyms.size} abbreviation(s) in tiers 1-3 have no glossary entry: ${[...acronyms].slice(0, 20).join(", ")}. Add { term, full, definition } for each${tag ? ` to translations."${tag}".glossary` : ""}, or spell it out in the text`);
  }

  // ---- number fidelity against the source ----
  if (numberPool) {
    const texts = [];
    const push = (where, s) => s && texts.push([where, String(s)]);
    // Items with a "derivation" (sum, share, count computed for the page) are exempt: the page shows how they were derived.
    const dv = (x) => !x?.derivation;
    push("tldr", d.tldr);
    push("decision", d.decision?.text);
    arr(d.stats).forEach((s, i) => dv(s) && push(`stats[${i}]`, s.value));
    arr(d.findings).forEach((f, i) => dv(f) && push(`findings[${i}]`, f.text));
    arr(d.insights).forEach((it, i) => {
      push(`insights[${i}].title`, it.title); push(`insights[${i}].body`, it.body);
      arr(it.evidence).forEach((e, j) => dv(e) && push(`insights[${i}].evidence[${j}]`, e.text));
      if (dv(it.chart)) arr(it.chart?.data).forEach((x, j) => push(`insights[${i}].chart.data[${j}]`, String(x.value)));
    });
    diagrams.forEach(([w, dg]) => dv(dg) && push(w, diagramText(dg)));
    // Tier 3 items and examples quoted from the source follow the same rule; a constructed example (kind "inference") may use plain hypothetical values.
    arr(d.groups).forEach((g, i) => {
      arr(g.items).forEach((it, j) => dv(it) && push(`groups[${i}].items[${j}]`, it.text));
      arr(g.examples).forEach((ex, j) => dv(ex) && (ex.kind ?? "fact") === "fact" && push(`groups[${i}].examples[${j}]`, ex.text));
    });
    const missing = [];
    for (const [where, s] of texts) {
      for (const m of s.match(/\d[\d.,]*\d|\d/g) || []) {
        const f = forms(m);
        if (f[0].length < 2 && !/%/.test(s)) continue; // single digits ("3 causes") are usually counts made for the page
        if (!f.some((x) => numberPool.has(x))) missing.push(`${where}: "${m}"`);
      }
    }
    if (missing.length)
      warns.push(
        `${missing.length} number(s) in tiers 1-2 not found in the source. Copy them exactly, or add a "derivation" to the item if they were computed; anything else is a fidelity bug:\n    ` +
          missing.slice(0, 25).join("\n    ") + (missing.length > 25 ? `\n    ... ${missing.length - 25} more` : "")
      );
  }
}

// ---- --skeleton <lang>: print the translation to fill in, then stop ----
if (skeletonLang) {
  if (!/^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(skeletonLang)) { console.error(`ERROR  "${skeletonLang}" is not a language code (use en, vi, ja, pt-BR)`); process.exit(2); }
  if (skeletonLang === primary) { console.error(`ERROR  "${skeletonLang}" is the page's own language (meta.language); a translation is for another one`); process.exit(2); }
  pullGlossary(data, "");
  const out = skeleton(data, "", "", null) || {};
  if (arr(data.glossary).length) out.glossary = data.glossary;
  if (!BUILTIN_LABELS.has(langOf(skeletonLang))) console.error(`NOTE   no built-in labels for "${langOf(skeletonLang)}": add "meta": { "labels": { ... } } to the translation (references/data-schema.md, meta)`);
  if (!data.meta?.source?.kind) delete out.meta?.source;
  process.stdout.write(JSON.stringify(out, null, 2) + "\n");
  process.exit(0);
}

// ---- run: the page, then each translation laid over it ----
{
  const pulled = pullGlossary(data, "");
  if (shared?.credit && (pulled || arr(data.glossary).some((g) => g?.from === shared.credit.name))) data.glossaryCredit = shared.credit;
  if (shared) console.log(`glossary: ${pulled} term(s) added from ${shared.from} (${shared.terms.length} in the file; the page's own entries take precedence)`);
  checkStructure(data);
  checkText(data, "");

  for (const [code, tr] of Object.entries(translations)) {
    const ctx = { missing: [], ignored: [], errors: [] };
    const merged = resolveLang(data, tr, code, ctx);
    const warns = scoped(WARNS, code), errors = scoped(ERRORS, code);
    ctx.errors.forEach((m) => errors.push(m));
    if (ctx.ignored.length) warns.push(`${ctx.ignored.length} field(s) that cannot be translated were ignored (ids, refs, kinds, numbers, the source): ${ctx.ignored.slice(0, 6).join(", ")}${ctx.ignored.length > 6 ? ", ..." : ""}`);
    if (ctx.missing.length) {
      const clip = (s) => (s.length > 40 ? s.slice(0, 40) + "..." : s);
      warns.push(`${ctx.missing.length} text field(s) have no translation and show in ${primary}: ${ctx.missing.slice(0, 6).map(([p, s]) => `${p} ("${clip(s)}")`).join(", ")}${ctx.missing.length > 6 ? ", ..." : ""}. Translate them, or repeat the text where it stays the same`);
    }
    if (arr(data.glossary).length && !Array.isArray(tr.glossary)) warns.push(`no glossary: the page's terms are explained in ${primary}. Add translations."${code}".glossary with each term's definition in this language`);
    const added = pullGlossary(merged, code);
    if (Array.isArray(tr.glossary) || added) tr.glossary = merged.glossary;
    if (shared?.credit && arr(merged.glossary).some((g) => g?.from === shared.credit.name)) data.glossaryCredit = shared.credit;
    checkText(merged, code);
  }
}

for (const w of WARNS) console.warn(`WARN   ${w}`);
for (const e of ERRORS) console.error(`ERROR  ${e}`);
if (ERRORS.length) {
  console.error(`\n${ERRORS.length} error(s); page not written.`);
  process.exit(1);
}

// ---- inject ----
const marker = "/*REPORT_DATA*/";
if (!template.includes(marker)) {
  console.error("ERROR  template.html has no /*REPORT_DATA*/ marker");
  process.exit(1);
}
if (Object.keys(translations).length) data.translations = translations;
// Math: render each $...$ / \[...\] once to MathML; the text itself is not changed.
{
  const math = {};
  const plainKeys = new Set(["label", "sub", "role", "note", "subtitle", "lead", "inLabel", "outLabel"]);
  const unrendered = [];
  let katex;
  const walk = (v, path) => {
    if (typeof v === "string") for (const m of v.matchAll(MATH_RE)) {
      if (m[1]) continue;
      const key = path.split(".").pop();
      if (!path.startsWith("source.") && (plainKeys.has(key) || /(^|\.)(meta|diagram|chart)\.title$|(insights|groups)\.\d+\.title$/.test(path))) unrendered.push(path);
      if (math[m[0]]) continue;
      const tex = (m[2] ?? m[3]).replace(/(\d),(\d)/g, "$1{,}$2"); // decimal comma without the math spacing
      katex ??= createRequire(import.meta.url)("./vendor/katex.cjs");
      try {
        const mml = katex.renderToString(tex, { output: "mathml", displayMode: m[2] != null, throwOnError: true, strict: "ignore" })
          .replace(/<annotation[\s\S]*?<\/annotation>/g, "").replace(/>~<\/mo>/g, ">\u02dc</mo>"); // ASCII tilde sits on the letter
        math[m[0]] = `<span class="math${m[2] != null ? " math-block" : ""}">${mml}</span>`;
      } catch (e) { console.warn(`WARN   math not rendered, shows as typed: ${m[0].slice(0, 80)} (${e.message.slice(0, 100)})`); }
    }
    else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(x, path ? `${path}.${k}` : k);
  };
  walk(data, "");
  if (unrendered.length) console.warn(`WARN   math in a field that is printed as plain text (${unrendered.slice(0, 5).join(", ")}): write it in words there`);
  if (Object.keys(math).length) {
    data.math = math;
    console.log(`math: ${Object.keys(math).length} expression(s) rendered`);
  }
}
// Keep the JSON inert inside <script>: no "</script", no "<!--".
const json = JSON.stringify(data, null, 1).replace(/</g, "\\u003c").replace(/[\u2028\u2029]/g, (c) => "\\u" + c.charCodeAt(0).toString(16));
const html = template.replace(marker, () => json).replace(/<title>[^<]*<\/title>/, () => `<title>${escapeHtml(data.meta.title)}</title>`);
const out = resolve(outPath);
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, html, "utf8");
console.log(`OK     wrote ${out} (${(html.length / 1024).toFixed(0)} KB, ${WARNS.length} warning(s)${Object.keys(translations).length ? `, languages: ${[primary, ...Object.keys(translations)].join(", ")}` : ""})`);

function escapeHtml(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
