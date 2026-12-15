#!/usr/bin/env node
// Split an original text into verbatim source sections (and tables) for tier 4.
//
//   node split-source.mjs <original.md|txt> <out.source.json>
//
// - Markdown headings (# to ######) start a new section; YAML frontmatter is skipped.
// - Text without headings is split every ~6 paragraphs into "Part N" sections.
// - Pipe tables become source tables (tbl1, tbl2, ...); the section keeps a short
//   "[Table tblN]" marker where the table was.
// - Prints "id  title" for every section and table, so refs can be written against them.
// Reference the output from the page JSON with  "source": { "include": "<out.source.json>" }
// and build.mjs inlines it.

import { readFileSync, writeFileSync } from "node:fs";

const [inPath, outPath] = process.argv.slice(2);
if (!inPath || !outPath) {
  console.error("usage: node split-source.mjs <original-text> <out.source.json>");
  process.exit(2);
}

let text = readFileSync(inPath, "utf8").replace(/\r\n/g, "\n");
text = text.replace(/^---\n[\s\S]*?\n---\n/, ""); // frontmatter is metadata, not content

const lines = text.split("\n");
const sections = [];
const tables = [];
let cur = null;
let inFence = false;

function start(title) {
  cur = { title, lines: [] };
  sections.push(cur);
}
start(""); // content before the first heading

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  if (/^\s*```/.test(line)) inFence = !inFence;
  const hm = !inFence && line.match(/^#{1,6}\s+(.*?)\s*#*\s*$/);
  if (hm) { start(hm[1]); continue; }
  // pipe table: header row followed by a |---| separator row
  if (!inFence && /^\s*\|.*\|\s*$/.test(line) && /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1] || "")) {
    const block = [];
    while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) block.push(lines[i++]);
    i--;
    const id = `tbl${tables.length + 1}`;
    tables.push(parseTable(id, block, cur.title));
    cur.lines.push("", `[Table ${id}]`, "");
    continue;
  }
  cur.lines.push(line);
}

function cells(row) {
  return row.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
}
function parseTable(id, block, near) {
  let head = cells(block[0]);
  let body = block.slice(2).map(cells);
  // Multi-row headers (a repeated label above sub-labels): merge the first body row into the header.
  const dup = new Set(head).size < head.length;
  if (dup && body.length && body[0].slice(0, 1).every((c) => c === "")) {
    head = head.map((h, k) => (body[0][k] ? `${h} / ${body[0][k]}` : h));
    body = body.slice(1);
  }
  const numeric = head.map((_, k) => body.every((r) => r[k] === "" || r[k] === undefined || /^-?\d+(\.\d+)?%?$/.test(r[k])) && body.some((r) => r[k]));
  return {
    id,
    title: near ? `${near} (table ${id.slice(3)})` : `Table ${id.slice(3)}`,
    columns: head.map((h, k) => ({ key: `c${k}`, label: h || " ", ...(numeric[k] ? { type: "number" } : {}) })),
    rows: body.map((r) => head.map((_, k) => r[k] ?? "")), // values stay strings: "1.00" must not become 1
  };
}

const out = [];
let n = 0;
for (const s of sections) {
  const body = s.lines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
  if (!body) continue; // a heading directly followed by a sub-heading
  if (!s.title) {
    // no headings at all: split long text into parts
    const paras = body.split(/\n{2,}/);
    for (let k = 0; k < paras.length; k += 6) out.push({ id: `s${++n}`, title: `Part ${Math.floor(k / 6) + 1}`, text: paras.slice(k, k + 6).join("\n\n") });
    continue;
  }
  out.push({ id: `s${++n}`, title: s.title, text: body });
}

writeFileSync(outPath, JSON.stringify({ sections: out, tables }, null, 1), "utf8");
for (const s of out) console.log(`${s.id.padEnd(6)} ${s.title}`);
for (const t of tables) console.log(`${t.id.padEnd(6)} ${t.title}  [${t.columns.length} cols, ${t.rows.length} rows]`);
console.log(`wrote ${outPath}`);
