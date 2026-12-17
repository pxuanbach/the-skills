#!/usr/bin/env node
// Build a re-present HTML page from its JSON, and check it against the original text.
//
//   node build.mjs <page.json> <out.html> [--source <original-text.md|txt>] [--glossary <file>] [--no-glossary]
// - Inlines "source": { "include": "<file>" } written by split-source.mjs.
// - Reads the shared glossary assets/glossary.md (a Markdown table: Term | Definition | Sources) and adds
//   the entries this page uses to its glossary. The page's own entries win. --glossary <file> reads another
//   file in the same format instead; --no-glossary skips it.
// - Validates the JSON shape (references/data-schema.md) and the tier caps.
// - Requires meta.audit (the recorded claim audit: claims checked, claims changed) and refuses to build without it.
// - Checks that every ref ("s3", "tbl1", ...) points at a real source section or table.
// - With --source: warns when a number quoted in tiers 1-2 does not appear in the
//   original text (a likely invented or mis-copied number).
// - Injects the JSON into assets/template.html and writes a single self-contained file.
// Exit code 1 on errors (page not written); warnings never block the build.

import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, resolve, join, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const flagVals = (name) => args.flatMap((a, i) => (a === name && args[i + 1] ? [args[i + 1]] : []));
const sourcePath = flagVals("--source")[0] ?? null;
const glossaryArg = flagVals("--glossary")[0] ?? null;
const [jsonPath, outPath] = args.filter((a, i) => !a.startsWith("--") && !["--source", "--glossary"].includes(args[i - 1]));

if (!jsonPath || !outPath) {
  console.error("usage: node build.mjs <page.json> <out.html> [--source <original-text>] [--glossary <file>] [--no-glossary]");
  process.exit(2);
}

const errors = [];
const warns = [];
let data;
try {
  data = JSON.parse(readFileSync(jsonPath, "utf8"));
} catch (e) {
  console.error(`ERROR  ${jsonPath} is not valid JSON: ${e.message}`);
  process.exit(1);
}

// "source": { "include": "x.source.json" } pulls in sections and tables written by split-source.mjs.
if (data.source?.include) {
  const p = isAbsolute(data.source.include) ? data.source.include : join(dirname(resolve(jsonPath)), data.source.include);
  try {
    const inc = JSON.parse(readFileSync(p, "utf8"));
    data.source = { sections: [...(inc.sections || []), ...(data.source.sections || [])], tables: [...(inc.tables || []), ...(data.source.tables || [])] };
  } catch (e) {
    console.error(`ERROR  cannot read source.include ${p}: ${e.message}`);
    process.exit(1);
  }
}

const arr = (v) => (Array.isArray(v) ? v : []);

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
if (!args.includes("--no-glossary")) {
  const src = glossaryArg || join(here, "..", "assets", "glossary.md");
  let md = null;
  if (existsSync(src)) md = readFileSync(src, "utf8");
  else if (glossaryArg) { console.error(`ERROR  --glossary file not found: ${src}`); process.exit(1); }
  const from = src;
  if (md) {
    const { terms, credit } = parseGlossary(md);
    const pageText = JSON.stringify({ ...data, glossary: undefined });
    const have = new Set(arr(data.glossary).flatMap((g) => [g?.term, ...arr(g?.aliases)]).filter(Boolean).map((x) => x.toLowerCase()));
    const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    // A one-word entry ("Turn", "Rules", "Session") is also an everyday word, so it must match its exact case.
    const used = (n) => new RegExp(`(?<![\\p{L}\\p{N}])${esc(n)}s?(?![\\p{L}\\p{N}])`, n === n.toUpperCase() || !/\s/.test(n) ? "u" : "iu").test(pageText);
    const exclude = new Set(arr(data.meta?.glossaryExclude).map((x) => String(x).toLowerCase()));
    let added = 0;
    const pulled = [];
    for (const g of terms) {
      const ns = [g.term, ...arr(g.aliases)];
      if (!g.definition || ns.some((n) => have.has(n.toLowerCase()) || exclude.has(n.toLowerCase())) || !ns.some(used)) continue;
      const entry = { ...g, from: credit?.name || "glossary" }; pulled.push(entry); data.glossary = [...arr(data.glossary), entry]; ns.forEach((n) => have.add(n.toLowerCase())); added++;
    }
    // Entries the page translated from the shared glossary keep "from" and "sources", so the credit line stays.
    if (credit && (added || arr(data.glossary).some((g) => g?.from === credit.name))) data.glossaryCredit = credit;
    console.log(`glossary: ${added} term(s) added from ${from} (${terms.length} in the file; the page's own entries take precedence)`);
    // The shared glossary is in English. On a page in another language, the agent translates what was pulled in.
    const lang = String(data.meta?.language || "en").toLowerCase().split("-")[0];
    if (lang !== "en" && pulled.length)
      warns.push(`${pulled.length} glossary term(s) came from ${from} in English: ${pulled.map((g) => g.term).join(", ")}. Copy each into the page's "glossary" with "definition" translated into "${lang}", keeping "term", "full", "sources", and "from": "${pulled[0].from}"`);
  }
}
const KINDS = ["fact", "inference", "assumption"];
const CONF = ["high", "medium", "low"];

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
// Characters, not words: Vietnamese and similar languages space every syllable, CJK spaces nothing.
if (data.tldr && data.tldr.length > 450) warns.push(`tldr is ${data.tldr.length} characters (limit 450); it should read in under 20 seconds`);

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
const diagrams = [["diagram", data.diagram], ...arr(data.insights).map((it, i) => [`insights[${i}].diagram`, it.diagram]), ...arr(data.groups).map((g, i) => [`groups[${i}].diagram`, g.diagram])].filter(([, x]) => x);
for (const [w, dg] of diagrams) {
  const types = ["flow", "sequence", "compare", "strip"];
  if (!types.includes(dg.type)) { errors.push(`${w}: type must be one of ${types.join(", ")}`); continue; }
  checkKind(w, dg.kind, false); checkRefs(w, dg.refs);
  const eid = (e) => e.id || `${e.from}>${e.to}`;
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
  const nodes = arr(dg.nodes), ids = new Set();
  nodes.forEach((n, j) => { if (n.shape && !["pill", "store", "external"].includes(n.shape)) errors.push(`${w}.nodes[${j}]: shape must be pill, store, or external`); if (!n.id || !n.label) errors.push(`${w}.nodes[${j}]: id and label are required`); if (ids.has(n.id)) errors.push(`${w}: node id "${n.id}" is used twice`); ids.add(n.id); });
  if (nodes.length > 9) warns.push(`${w}: ${nodes.length} nodes; above 9 a diagram stops being readable, so split it or merge steps`);
  const cols = new Set(nodes.map((n, j) => n.col ?? j));
  arr(dg.lanes).forEach((ln, j) => { if (!ln.label) errors.push(`${w}.lanes[${j}]: label is required`); if (!Number.isInteger(ln.from) || (ln.to != null && (!Number.isInteger(ln.to) || ln.to < ln.from))) errors.push(`${w}.lanes[${j}]: from (and to) must be layer numbers, with to >= from`); });
  if (cols.size > 5) warns.push(`${w}: ${cols.size} columns; above 5 the text shrinks on a laptop. Merge nodes or wrap into rows`);
  const edgeList = dg.type === "compare" ? arr(dg.states).flatMap((st) => arr(st.edges)) : arr(dg.edges);
  edgeList.forEach((e) => { for (const k of ["from", "to"]) if (!ids.has(e[k])) errors.push(`${w}: edge ${eid(e)}: ${k} "${e[k]}" is not a node id`); });
  const known = new Set([...ids, ...edgeList.map(eid)]);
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
      if (!ids.has(k)) errors.push(`${fw}.level: "${k}" is not a node id`);
      const num = typeof v === "number" ? v : v?.value;
      if (typeof num !== "number" || num < 0 || num > 1) errors.push(`${fw}.level.${k} must be a number from 0 to 1, or { value: 0..1, text }`);
      if (v && typeof v === "object" && v.text != null && (typeof v.text !== "string" || v.text.length > 8)) errors.push(`${fw}.level.${k}.text must be a short string (8 characters at most, e.g. "10/10")`);
    }
  }
  if (leveled && !dg.note) warns.push(`${w}: gauges (level) are drawn, not printed; add a note saying whether they are the author's numbers or a qualitative illustration`);
  const gaugedNodes = new Set(frameList.flatMap(([, st]) => Object.keys(st.level && typeof st.level === "object" ? st.level : {})));
  if (gaugedNodes.size > 3) warns.push(`${w}: ${gaugedNodes.size} nodes have gauges; more than 3 and the reader cannot tell which one matters`);
  if (dg.type === "flow") {
    arr(dg.steps).forEach((st, j) => { arr(st.pulse).forEach((id) => { if (!ids.has(id)) errors.push(`${w}.steps[${j}].pulse: "${id}" is not a node id`); }); if (arr(st.pulse).length > 2) warns.push(`${w}.steps[${j}]: more than 2 pulses in one step; emphasis only works on one or two parts`); arr(st.show).forEach((id) => { if (!known.has(id)) errors.push(`${w}.steps[${j}].show: "${id}" is not a node or edge id (edges are "from>to" unless they set id)`); }); if (!st.caption) warns.push(`${w}.steps[${j}]: no caption`); checkRefs(`${w}.steps[${j}]`, st.refs); });
    if (arr(dg.steps).length > 8) warns.push(`${w}: ${dg.steps.length} steps; keep it to 8`);
  } else {
    if (arr(dg.states).length < 2) errors.push(`${w}: compare needs at least 2 states`);
    arr(dg.states).forEach((st, j) => { if (!st.label) errors.push(`${w}.states[${j}]: label is required`); arr(st.highlight).forEach((id) => { if (!ids.has(id)) errors.push(`${w}.states[${j}].highlight: "${id}" is not a node id`); }); checkRefs(`${w}.states[${j}]`, st.refs); });
  }
}
// The visible text of diagrams, for the number and abbreviation checks.
const levelText = (st) => Object.values(st?.level && typeof st.level === "object" ? st.level : {}).map((v) => v?.text);
const diagramText = (dg) => [dg.title, dg.caption, dg.note, ...arr(dg.steps).flatMap(levelText), ...arr(dg.states).flatMap(levelText), ...arr(dg.nodes).flatMap((n) => [n.label, n.sub]), ...arr(dg.edges).map((e) => e.label), ...arr(dg.steps).map((x) => x.caption),
  ...arr(dg.actors).map((a) => a.label), ...arr(dg.messages).flatMap((m) => [m.label, m.note]), ...arr(dg.states).flatMap((st) => [st.label, st.caption, ...arr(st.edges).map((e) => e.label)]),
  dg.lead, ...arr(dg.segments).flatMap((x) => [x.role, x.text, x.translation]), dg.meter?.label, dg.meter?.thresholdLabel, dg.meter?.pass, dg.meter?.fail].filter(Boolean).join("\n");

// ---- glossary: well-formed entries, and every abbreviation a reader meets in tiers 1-3 is explained ----
{
  const seen = new Set();
  arr(data.glossary).forEach((g, i) => {
    if (!g?.term || !g?.definition) return errors.push(`glossary[${i}]: term and definition are both required`);
    if (seen.has(g.term)) warns.push(`glossary: "${g.term}" is listed twice`);
    seen.add(g.term);
  });
  // A multi-word entry ("NVIDIA RTX 3090") also covers the abbreviations inside it.
  const known = new Set(arr(data.glossary).flatMap((g) => [g?.term, ...arr(g?.aliases)]).filter(Boolean).flatMap((n) => [n, ...String(n).split(/[\s/-]+/)]));
  const visible = [data.tldr, data.decision?.text, ...arr(data.stats).flatMap((s) => [s.label, s.note]), ...arr(data.findings).map((f) => f.text),
    ...arr(data.insights).flatMap((it) => [it.title, it.body, it.so_what, it.next, ...arr(it.evidence).map((e) => e.text)]),
    ...arr(data.groups).flatMap((g) => [g.title, g.summary, ...arr(g.items).flatMap((it) => [it.title, it.text])]),
    ...arr(data.caveats).map((c) => c.text), ...diagrams.map(([, dg]) => diagramText(dg))].filter(Boolean).join("\n");
  const acronyms = new Set();
  for (const m of visible.matchAll(/(?<![\p{L}\p{N}_`])[A-Z][A-Z0-9]*[A-Z][A-Z0-9]*(?:s)?(?![\p{L}\p{N}_])/gu)) {
    const a = m[0].replace(/(?<=[A-Z0-9])s$/, "");
    if (!known.has(a) && !known.has(m[0])) acronyms.add(a);
  }
  if (acronyms.size) warns.push(`${acronyms.size} abbreviation(s) in tiers 1-3 have no glossary entry: ${[...acronyms].slice(0, 20).join(", ")}. Add { term, full, definition } for each, or spell it out in the text`);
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

// ---- number fidelity against the source ----
if (sourcePath) {
  const norm = (s) => s.replace(/[\s ]/g, "").replace(/,/g, ".").replace(/\.$/, "");
  const sourceText = readFileSync(sourcePath, "utf8");
  // A number can be written "6.300", "6,300" or "6300", and "1,84" or "1.84": keep every reading.
  const forms = (m) => {
    const out = [norm(m)];
    const t = m.replace(/[\s\u00a0]/g, "");
    if (/^\d{1,3}([.,]\d{3})+$/.test(t)) out.push(t.replace(/[.,]/g, ""));
    const v = parseFloat(norm(m)); if (!isNaN(v)) out.push(String(v)); // "0.90" and 0.9 are the same number
    return out;
  };
  const pool = new Set((sourceText.match(/\d[\d.,\s\u00a0]*\d|\d/g) || []).flatMap((m) => [...forms(m), ...m.split(/[\s\u00a0]+/).flatMap(forms)]));
  // Also accept numbers that only exist inside the JSON's own source tier (it is a verbatim copy).
  const texts = [];
  const push = (where, s) => s && texts.push([where, String(s)]);
  // Items with a "derivation" (sum, share, count computed for the page) are exempt: the page shows how they were derived.
  const d = (x) => !x?.derivation;
  push("tldr", data.tldr);
  push("decision", data.decision?.text);
  arr(data.stats).forEach((s, i) => d(s) && push(`stats[${i}]`, s.value));
  arr(data.findings).forEach((f, i) => d(f) && push(`findings[${i}]`, f.text));
  arr(data.insights).forEach((it, i) => {
    push(`insights[${i}].title`, it.title); push(`insights[${i}].body`, it.body);
    arr(it.evidence).forEach((e, j) => d(e) && push(`insights[${i}].evidence[${j}]`, e.text));
    if (d(it.chart)) arr(it.chart?.data).forEach((x, j) => push(`insights[${i}].chart.data[${j}]`, String(x.value)));
  });
  diagrams.forEach(([w, dg]) => d(dg) && push(w, diagramText(dg)));
  // Tier 3 items and examples quoted from the source follow the same rule; a constructed example (kind "inference") may use plain hypothetical values.
  arr(data.groups).forEach((g, i) => {
    arr(g.items).forEach((it, j) => d(it) && push(`groups[${i}].items[${j}]`, it.text));
    arr(g.examples).forEach((ex, j) => d(ex) && (ex.kind ?? "fact") === "fact" && push(`groups[${i}].examples[${j}]`, ex.text));
  });
  const missing = [];
  for (const [where, s] of texts) {
    for (const m of s.match(/\d[\d.,]*\d|\d/g) || []) {
      const f = forms(m);
      if (f[0].length < 2 && !/%/.test(s)) continue; // single digits ("3 causes") are usually counts made for the page
      if (!f.some((x) => pool.has(x))) missing.push(`${where}: "${m}"`);
    }
  }
  // Tier 4 must be a verbatim copy: every paragraph of every source section should exist in the original.
  const flat = (t) => t.replace(/\s+/g, " ").trim();
  const whole = flat(sourceText);
  for (const sec of arr(data.source?.sections)) {
    const paras = String(sec.text || "").split(/\n{2,}/).map(flat).filter((x) => x.length > 20);
    const off = paras.filter((x) => !whole.includes(x));
    if (off.length) warns.push(`source section ${sec.id}: ${off.length} of ${paras.length} paragraph(s) are not verbatim in the source (first: "${off[0].slice(0, 70)}...")`);
  }
  if (missing.length)
    warns.push(
      `${missing.length} number(s) in tiers 1-2 not found in the source. Copy them exactly, or add a "derivation" to the item if they were computed; anything else is a fidelity bug:\n    ` +
        missing.slice(0, 25).join("\n    ") + (missing.length > 25 ? `\n    ... ${missing.length - 25} more` : "")
    );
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

for (const w of warns) console.warn(`WARN   ${w}`);
for (const e of errors) console.error(`ERROR  ${e}`);
if (errors.length) {
  console.error(`\n${errors.length} error(s); page not written.`);
  process.exit(1);
}

// ---- inject ----
const template = readFileSync(join(here, "..", "assets", "template.html"), "utf8");
const marker = "/*REPORT_DATA*/";
if (!template.includes(marker)) {
  console.error("ERROR  template.html has no /*REPORT_DATA*/ marker");
  process.exit(1);
}
// Keep the JSON inert inside <script>: no "</script", no "<!--".
const json = JSON.stringify(data, null, 1).replace(/</g, "\\u003c").replace(/[\u2028\u2029]/g, (c) => "\\u" + c.charCodeAt(0).toString(16));
const html = template.replace(marker, () => json).replace(/<title>[^<]*<\/title>/, () => `<title>${escapeHtml(data.meta.title)}</title>`);
const out = resolve(outPath);
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, html, "utf8");
console.log(`OK     wrote ${out} (${(html.length / 1024).toFixed(0)} KB, ${warns.length} warning(s))`);

function escapeHtml(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
