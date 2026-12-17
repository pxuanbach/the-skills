# Page JSON schema

The template reads one JSON object from its `#report-data` block. Every field except `meta.title`, `meta.audit`, `tldr`, and `source` is optional, and the page hides a tier that has no content.

Text fields accept a small inline markdown subset: `**bold**`, `` `code` ``, and `[text](https://...)`. A blank line starts a new paragraph in `body` and `text` fields. Everything else is shown as plain text (HTML is escaped), so the page cannot be broken by the report's content.

## Top level

| Field | Type | Notes |
|---|---|---|
| `meta` | object | Required. See below. |
| `tldr` | string | Required. 1 to 3 sentences with the text's gist (see the kind-of-text table in SKILL.md). |
| `decision` | `{ label?, text }` | The one action that follows. `label` defaults to "Next step" in the page language. |
| `stats` | `Stat[]` | Up to 4 headline numbers. |
| `findings` | `Claim[]` | Up to 5 key findings. |
| `diagram` | `Diagram` | Optional. One diagram under the tier 1 answer, only when the gist is a mechanism. See Diagram. |
| `insights` | `Insight[]` | Tier 2. 2 to 7 entries. |
| `groups` | `Group[]` | Tier 3. Collapsible groups; the first opens by default. |
| `caveats` | `Caveat[]` | Gaps, conflicts, limitations, assumptions. Shown in tier 3. |
| `glossary` | `Term[]` | The page's terms. Every occurrence in all four tiers gets a hover tooltip. See Term. |
| `source` | `{ include?, sections?, tables? }` | Required, with at least one section or table. Tier 4. `include` names a file written by `scripts/split-source.mjs`, relative to the page JSON; `build.mjs` inlines it. |

## meta

```json
{
  "title": "Checkout errors doubled in November, mostly from the payment gateway",
  "subtitle": "Readable version of the November API report, for deciding what to fix first.",
  "language": "en",
  "generated": "2026-12-15",
  "audit": { "claims": 16, "changed": 2, "note": "1 overstated finding reworded, 1 title completed" },
  "source": { "name": "api-report-nov.md", "kind": "AI-generated performance report", "date": "Nov 2026" }
}
```

`audit` is required: the record of the claim audit (SKILL.md, step 4). `claims` is how many claims you checked against their refs (at least the `tldr`, every finding, every insight, every tier 3 item, and every tier 3 example), `changed` is how many you fixed, and `note` (optional) says what changed. `build.mjs` fails without it, and also when `claims` is below that minimum or `changed` is above `claims`. The `decision` and diagram step captions are checked as part of the claim they restate and are not counted.

`language` selects the page's built-in labels. `en` and `vi` are built in; any other value falls back to English labels unless you add `labels`. Write `title` as the conclusion, not as the text's name.

`labels` (optional) overrides any page label, for example in Japanese:

```json
"labels": { "depth": "読む深さ", "t1": "要点", "t2": "洞察", "t3": "詳細", "t4": "原文", "min": "分",
  "conf": { "high": "確信度：高", "medium": "確信度：中", "low": "確信度：低" },
  "items": "{n} 件", "rows": "{n} / {total} 行", "foot": "{date} に作成。数値と引用は原文のまま。" }
```

Keys: `depth`, `t1`-`t4`, `t1lead`-`t4lead`, `min`, `stop`, `next`, `fact`, `inference`, `assumption`, `conf` {high, medium, low}, `soWhat`, `evidence`, `nextStep`, `asTable`, `asChart`, `expand`, `collapse`, `theme`, `print`, `caveats`, `glossary`, `dgPlay`, `dgPause`, `dgReplay`, `dgPrev`, `dgNext`, `dgAll`, `dgStep` ("{n}", "{total}"), `dgAsSteps`, `dgAsDiagram`, `example`, `dgHint`, `dgKeyStore`, `dgKeyExt`, `dgKeyAsync` (the key that explains the shapes a diagram uses), `gTerm`, `gFull`, `gDef`, `gAll`, `gTool`, `gSrc`, `gFrom` (credit line, ends with a space before the source name), `ctype` {gap, conflict, assumption, limit}, `items` ("{n}"), `search`, `all`, `rows` ("{n}", "{total}"), `csv`, `noRows`, `src`, `other`, `derived`, `foot` ("{date}"). Any key left out keeps the English label.

## Stat

```json
{ "value": "412 ms", "label": "p95 latency, SLO 350 ms", "note": "October: 287 ms", "refs": ["s3"] }
```

`value` is a string, so it keeps the source's formatting and unit exactly. Use a stat only for a number the reader should remember.

## derivation

Stats, findings, evidence items, and charts accept an optional `derivation` string for numbers computed for the page rather than copied (counts, sums, shares, ranges):

```json
{ "value": "45", "label": "Products priced 20-50 USD", "derivation": "count of rows in tbl1 with 20 <= Price <= 50", "refs": ["tbl1"] }
```

The page shows it under the item ("Derived: ..."), and `build.mjs` skips the number check for that item. Texts that are mostly tables need this for nearly every tier 1 number; use it only for numbers you actually computed.

## Claim (findings, group items)

```json
{ "text": "Checkout errors are 2.4%, mostly 504 timeouts.", "kind": "fact", "refs": ["s4"] }
```

- `kind`: `fact` (the source says it), `inference` (your interpretation), or `assumption`. Findings default to `fact`.
- `refs`: source ids. A ref can also be `{ "id": "s4", "label": "§4" }` to change the chip text.
- Group items also take a `title`.

## Insight

```json
{
  "id": "payment",
  "title": "The payment gateway causes both the latency and the errors",
  "kind": "inference",
  "confidence": "high",
  "body": "`POST /payment/confirm` is the slowest endpoint and has the most errors...",
  "chart": { "type": "bar", "...": "see Charts" },
  "diagram": { "type": "compare", "...": "see Diagram" },
  "so_what": "This is the revenue path; on Nov 14 its error rate reached 18%.",
  "evidence": [ { "text": "2.9% errors, 68% of them 504", "refs": ["s4"] } ],
  "next": "Move payment confirmation to an async webhook."
}
```

- `title` is the claim itself, as a sentence.
- `kind` defaults to `inference`, because most insights interpret the data.
- `confidence`: `high`, `medium`, or `low`. Match the source's own certainty and the strength of the evidence.
- `evidence` items take `refs` (array) or `ref` (single id).

## Group

```json
{
  "id": "recs",
  "title": "How is an error counted, and why does a 409 become one?",
  "summary": "Only 5xx counts; the gateway turns some 409s into 500s.",
  "open": false,
  "items": [ { "title": "Only 5xx responses count as errors", "text": "4xx are mostly client mistakes...", "kind": "fact", "refs": ["s2"] } ],
  "examples": [ { "title": "One 409 at inventory", "text": "Two orders hold the same SKU...", "kind": "inference", "refs": ["s2", "s4"] } ],
  "chart": { "type": "timeline", "events": [] },
  "table": { "columns": [], "rows": [] }
}
```

A group can hold any mix of `items`, `examples`, one `diagram`, one `chart`, and one `table`. Write `title` as the reader's question and each item `title` as a claim (writing rules: `representation-guide.md`, "Writing tier 3 groups"). An example is `{ title?, text, kind?, refs? }`, shown in a shaded box labeled "Example": `kind` is `fact` (default, needs refs) when quoted from the source, `inference` when you constructed it. The build checks numbers in items and in `fact` examples against the source. `summary` is shown while the group is collapsed, so it must stand alone. A table with more than 8 rows gets search and sort controls.

## Caveat

```json
{ "type": "gap", "text": "Search logs are missing for 47 minutes on Nov 6.", "refs": ["s8"] }
```

`type`: `gap` (missing data), `conflict` (sources disagree), `limit` (scope limitation), `assumption`.

## Term (glossary entry)

| Field | Type | Notes |
|---|---|---|
| `term` | string | Required. As it appears in the text: `LLM`, `attention head`. |
| `full` | string | What an abbreviation stands for: `Large Language Model`. Shown under the term in the tooltip and the table. |
| `aliases` | string[] | Other spellings to map too: `["LLMs"]`, `["head", "heads"]`. |
| `definition` | string | Required. One or two plain sentences in the page language, by `writing-style.md`. |
| `sources` | `{ label, url }[]` | Optional links shown in the tooltip and the table's Sources column. Entries from `assets/glossary.md` come with them. |
| `from` | string | Set to the shared glossary's name (`"UtilKits Glossary"`) when the entry is a translation of one of its terms, so the table keeps the credit line. |

Matching: a name with no lower-case letters (an abbreviation) matches its exact case; other names ignore case. Both also match with a trailing "s". Links, code, controls, and the page title are not marked. Keep aliases specific: a common word as an alias ("model") underlines the whole page.

The build adds entries from the shared glossary `assets/glossary.md` (a Markdown table `| **Term** | Definition | Sources |`) when the page uses them; those carry `sources` (`[{ label, url }]`, shown in the tooltip and a Sources column) and the table gets a credit line. One-word entries match only their exact case. The page's own entries take precedence, so redefine a term here when this text uses it differently, or put it in `meta.glossaryExclude` (string array) to keep it out.

## Table (in groups and in source.tables)

```json
{
  "id": "tbl1",
  "title": "Appendix A. Per-endpoint metrics",
  "columns": [
    { "key": "service", "label": "Service", "filter": true },
    { "key": "endpoint", "label": "Endpoint" },
    { "key": "p95", "label": "p95 (ms)", "type": "number" }
  ],
  "rows": [ ["checkout", "POST /payment/confirm", 1840] ]
}
```

- Rows are arrays in column order, or objects keyed by `key`.
- Cells are displayed exactly as stored (no rounding or locale formatting), because tables are where the reader checks the page against the source.
- `type: "number"` right-aligns the column, uses tabular figures, and sorts numerically. Store numbers as JSON numbers; a cell such as `"< 0.3"` may stay a string.
- `filter: true` on one text column adds a dropdown filter.
- `id` and `title` are required for source tables, because refs point at them.

## Source section

```json
{ "id": "s3", "title": "3. Latency", "text": "Verbatim text of the section.\n\nNext paragraph." }
```

Copy the original text exactly. Keep the original headings as titles. Ids must be unique across sections and tables.

## Diagram

A diagram is a small step-through picture of a mechanism. When to use one and how to write it: `illustration-guide.md`. Allowed as `diagram` at the top level (shown in tier 1 under the answer), on an insight, or on a group. It opens on the whole picture with numbered steps; the reader moves with Next and Previous (or arrow keys), or Play, which waits long enough to read each caption. It never starts by itself. On wide screens a `flow` step's caption appears in a callout under the active node. It prints with every step listed. "Show as steps" turns it into a numbered list, which is also what screen readers get.

Common fields: `type` (`flow`, `sequence`, `compare`, `strip`), `title`, `kind` (`fact` when the author describes this mechanism, `inference` when you assembled it), `refs`, `note`, `caption` (shown before the first step).

**flow**: a process or pipeline.

| Field | Notes |
|---|---|
| `nodes[]` | `{ id, label, sub?, col, row?, tone?, shape? }`. `col` is the layer, left to right (0, 1, 2 ...); `row` stacks nodes in the same layer (fractions like 0.5 center a node between two rows). On narrow screens the grid turns vertical. `tone`: `accent`, `good`, `bad`, `muted`. `shape`: `pill` for a decision or check, `store` for a data store (database, queue, cache, file; drawn as a cylinder), `external` for a party outside the system (user, third-party service; square corners, heavier outline). |
| `edges[]` | `{ from, to, label?, tone?, id?, style?, blocked? }`. `blocked: true` stops the line at a red bar short of `to`: a rejected, denied, or forbidden route (in a `compare`, an edge is blocked in every state or none). An edge's id is `"from>to"` unless you set `id`. In a data-flow diagram `label` names the data that moves ("order JSON"). `style: "dashed"` marks an async, optional, or return flow. An edge to an earlier layer (a loop, retry, or reply) is drawn under the row of nodes (to their right on phones), and an edge that would pass through a node it skips is drawn over the row (to their left on phones), so neither hides behind a node. An arc uses the other side when a node in its span is in the way. |
| `lanes[]` | Optional. `{ label, from, to? }`: a named band behind layers `from` to `to` (client, services, storage; trust zones; teams). Use it when the text groups components that way; skip it otherwise. |
| `steps[]` | `{ caption, show[], pulse[]?, level?, refs? }`. `pulse` lists up to 2 node ids that swell once to draw the eye (the bottleneck, the bypassed check). `show` lists node and edge ids lit in that step; earlier steps stay visible, later ones are dimmed. `level` is `{ nodeId: 0..1 }` or `{ nodeId: { value: 0..1, text } }`, where `text` (8 characters at most, such as "10/10" or "1840 ms") is printed beside the bar and checked against the source like other numbers: a gauge bar inside the node (load, queue length, pool in use, time waited against a timeout). A node keeps its last level until a later step changes it; the whole-picture view shows the levels of the last step. At 0.9 or more, or on a `tone: "bad"` node, the bar is red (green on a `tone: "good"` node). The bar is not read out and not in the "show as steps" list, so the step caption must say what it shows ("all 10 connections are taken"). |

**sequence**: parties exchanging messages over time. `actors[]` `{ id, label, tone? }`; `messages[]` `{ from, to, label, note?, tone?, style?, refs? }`. `style: "dashed"` draws a reply or async message. Each message is one step; `note` is its caption (defaults to `label`). `from` equal to `to` draws a self-step.

**compare**: the same nodes in two or more states. `nodes[]` as in flow; `states[]` `{ label, caption, highlight[], edges[], level?, refs? }`. Each state's `edges` carry `weight` (0 to 1, line thickness), `label`, `tone`. Edges missing from a state fade out. `level` works as in flow, but each state shows only its own levels. The reader switches states with tabs.

**strip**: the source's own example, shaded by where the weight goes. Use it when the text gives a concrete example (a prompt, a request, a sentence, a budget line) and the point is which part of it matters in each case.

| Field | Notes |
|---|---|
| `lead` | One line saying what the shading means. |
| `segments[]` | `{ id, role, text, translation?, tone? }`. `text` is quoted from the source; `translation` goes underneath when the page language differs. `tone: "bad"` for the attacker's or faulty part. |
| `states[]` | `{ label, caption, weights: { segmentId: 0..1 }, meter?, tone?, refs? }`. A segment missing from `weights` is not present in that state and folds away. |
| `meter` | Optional `{ label, threshold (0..1), thresholdLabel, pass, fail }`. Each state's `meter` value draws a bar against the threshold with the pass or fail word. |

Weights, meter values, and `level` gauges are drawn, not printed. Unless they are the author's numbers, say in `note` that they are a qualitative illustration; the build warns when a strip or a diagram with gauges has no `note`.

```json
"diagram": {
  "type": "flow", "title": "How a request is checked", "kind": "fact", "refs": ["s4"],
  "nodes": [
    { "id": "in", "label": "Request", "col": 0 },
    { "id": "check", "label": "Score vs threshold", "col": 1, "shape": "pill" },
    { "id": "ok", "label": "Accept", "col": 2, "row": 0, "tone": "good" },
    { "id": "no", "label": "Reject", "col": 2, "row": 1, "tone": "bad" }
  ],
  "edges": [{ "from": "in", "to": "check" }, { "from": "check", "to": "ok" }, { "from": "check", "to": "no" }],
  "steps": [
    { "caption": "Each request gets a score.", "show": ["in", "in>check", "check"] },
    { "caption": "At or above the threshold it is accepted.", "show": ["check>ok", "ok"] },
    { "caption": "Below the threshold it is rejected.", "show": ["check>no", "no"] }
  ]
}
```

The build checks that every id resolves, warns above 9 nodes, 5 columns, or 8 steps, and runs labels and captions through the number and abbreviation checks.

## Charts

All charts take `title`, optional `unit`, optional `derivation`, optional `decimals` (minimum decimal places shown, so 0.9 can display as 0.90 like the source), and optional `note` (one line under the chart, for the takeaway or a caveat). Every chart except `timeline` has a "show as table" toggle.

| type | Fields | Use for |
|---|---|---|
| `bar` | `data: [{ label, value, note? }]`, `highlight?: [label]`, `sort?: false` | Comparing magnitudes across items. Sorted descending unless `sort: false` (use that when the order means something, such as age bands). `highlight` dims every other bar. |
| `share` | `data: [{ label, value }]` | Parts of one whole. More than 5 parts fold into "Other". |
| `line` | `x: [label]`, `series: [{ name, values }]`, `zero?: false`, `xLabel?` | Change over an ordered axis (time). Up to 3 series. The y-axis starts at zero unless `zero: false`. |
| `timeline` | `events: [{ date, title, text?, refs? }]` | Events in order. |

`value` and `values` must be JSON numbers. Use `null` in a line series for a missing point; never fill it in.

## Minimal complete example

```json
{
  "meta": { "title": "The migration can ship on Friday", "language": "en", "audit": { "claims": 3, "changed": 0 } },
  "tldr": "All 14 blocking tests pass. One non-blocking risk remains: the rollback script was not rehearsed.",
  "findings": [
    { "text": "14 of 14 blocking tests pass.", "kind": "fact", "refs": ["s1"] },
    { "text": "Rollback is untested, so a failure on Friday would take longer to recover.", "kind": "inference", "refs": ["s2"] }
  ],
  "source": {
    "sections": [
      { "id": "s1", "title": "Test results", "text": "14 of 14 blocking tests pass..." },
      { "id": "s2", "title": "Open risks", "text": "The rollback script has not been rehearsed..." }
    ]
  }
}
```
