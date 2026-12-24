# Representation guide

Pick the form from the job the content does, not from what looks impressive. Every chart costs the reader attention; spend it only where seeing the shape beats reading the numbers.

## Choosing a form

| The content is... | Use | Not |
|---|---|---|
| One number the reader must remember | `stats` entry (tier 1) | A chart with one bar |
| Two or three numbers | A sentence ("p95 rose from 287 ms to 412 ms") | A chart |
| The same measure across 3 to 15 items | `bar` chart | A table, unless exact lookup matters more than ranking |
| Parts of one whole, up to 5 parts | `share` chart | A pie (the template has none), or bars that hide that the parts add up to 100% |
| A measure over time, 4 or more points | `line` chart | Bars per period |
| Events in order | `timeline` chart | Prose paragraphs with dates buried inside |
| Many items with several attributes each | Table in a group (search and sort appear above 8 rows) | Several charts |
| Items compared on the same criteria | Table with one row per item and one column per criterion | Separate paragraphs per item |
| Steps, recommendations, options | Group with `items`, each stating its reason | A bare list of names |
| How a method, rule, or metric works | Group titled as the question, `items` that answer it, an `example` | A list of terms with definitions |
| An explanation or an argument | `body` text | Bullets that break the reasoning apart |
| Raw data the reader may want to check or export | `source.tables` (tier 4) | Pasting it into tier 2 |
| One input transformed stage by stage, "how does X work" | `trace` diagram: what goes in, what works on it, what comes out | A paragraph naming the stages |
| A process, pipeline, or mechanism: things happen in order and one feeds the next | `flow` diagram with `steps` | A numbered list when the order is the only point |
| Who sends what to whom: a protocol, an API call chain, an attack path, a hand-off between teams | `sequence` diagram | A paragraph that names four parties and loses the reader |
| The same system in two states: normal vs. failure, before vs. after a change, with vs. without a fix | `compare` diagram | Two separate diagrams the reader has to diff by eye |
| A concrete example from the source (a prompt, a request, a sentence) where the point is which part matters, and how that shifts between cases | `strip` diagram | Boxes that restate the prose in the abstract |

Rules of thumb:

- **Diagrams** (`trace`, `flow`, `sequence`, `compare`, `strip`) are for key points that move: a mechanism, an interaction, a change of state, or a concrete example. Choosing, writing, and checking them is covered in `illustration-guide.md`.

- **Exact values or the overall shape?** If the reader needs exact values (lookup), use a table. If they need to see the overall pattern, use a chart.
- **More than 15 bars:** show the top 10 in the chart, keep all rows in a table.
- **Two measures with different units** (latency and error rate): two charts, never one chart with two axes.
- **Do not chart data the source does not give.** If the text has only a summary ("rose about 40%"), state it in text. Never generate points to draw a curve.
- **Use `highlight`** on a bar chart when one item is the point of the insight. Write the takeaway in `note`.

## Wording

**Titles state the claim.**

| Weak | Strong |
|---|---|
| Latency analysis | Five endpoints cause 61% of the waiting time |
| Cost overview | Search drove most of the 12% cost increase |
| Incidents | None of the three incidents caused an outage, but Nov 14 hit payments |

**`tldr`:** give the point the text was written to make, with the one or two numbers that carry it and the direction (better, worse, on track). Do not describe the text ("This report analyzes...").

**`findings`:** each finding is one sentence that holds without its neighbors. Order them by importance, not by where they appear in the source. Put at most 1 or 2 `inference` findings in tier 1; the rest belong in tier 2 with their evidence.

**`so_what`:** the consequence for the reader (cost, risk, user impact, a deadline), not a restatement of the body.

**`next`:** concrete and small enough to start ("Assign an owner to each of the five endpoints"), not a goal ("Improve performance").

**`summary` on groups:** the group's conclusion in one line, because collapsed groups show only this. "Checkout and inventory miss the SLO; the other four are under 0.3%" beats "Error rates by service".

**`caveats`:** name what is missing and what it affects ("Search numbers for Nov 6 may be low"). Every caveat the source states goes in; add your own when you find a contradiction between sections (`type: "conflict"`).

## Writing tier 3 groups

Tier 3 holds the questions a reader still has after the insights. A group that only names and defines concepts reads as a list of keywords: the reader learns what the words mean and still cannot follow how or why.

- **Open each item in plain words**, one sentence a newcomer can follow, then give the technical statement with its terms, numbers, and formulas.

- **Title the group as the reader's question:** "How is an error counted, and why does a 409 become one?", not "Error measurement".
- **Each item states a claim, its reason, and where it leads.** The title is the claim ("Only 5xx responses count as errors"), the text says why ("4xx are mostly client mistakes") and what follows ("so a gateway that rewrites 409 to 500 adds to the error rate"). Say what each step fixes in the one before it.
- **A threshold or parameter comes with its purpose** ("specificity of at least 95%, so the indicator rarely fires on benign packages"), never as a bare list of numbers.
- **Definitions belong in `glossary`.** Use an item only to explain a term when the text's argument depends on it.
- **Add 1 or 2 `examples` when the text describes a process, rule, metric, or formula.** An example follows one concrete case through the rule: the inputs, what the rule does at each point, the result.
  - Prefer an example the source gives: quote it, set `kind: "fact"`, and add refs.
  - If the source has none, construct one from the source's own rule and numbers and set `kind: "inference"`. Use numbers from the source, or plain values the text says are hypothetical ("say, 3 requests"). Never present a constructed example as the author's.
- **Cover what the reader needs to follow the text.** Sections with no ref anywhere in tiers 1 to 3 are invisible to a reader who stops before tier 4; the build lists them. References, acknowledgements, and boilerplate can stay out.
- A table in a group gets a line on how to read it (which column or row to look at first) in `summary` or an item.

Weak: title "Errors", text "Only 5xx responses." Strong: group "How is an error counted, and why does a 409 become one?" with the rule, its reason, and an example that follows one 409 through the gateway.

## Confidence

| Level | Use when |
|---|---|
| `high` | The source states it directly with data, or several independent sections agree |
| `medium` | The data supports it but another explanation is plausible, or it depends on one data point |
| `low` | It is a reasonable reading, but the source gives little direct evidence. Still worth showing, labeled |

When the source itself is uncertain ("estimated", "may"), confidence cannot be higher than the source's.
