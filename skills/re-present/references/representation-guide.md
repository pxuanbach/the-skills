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
| Steps, recommendations, options | Group with `items` | One long paragraph |
| An explanation or an argument | `body` text | Bullets that break the reasoning apart |
| Raw data the reader may want to check or export | `source.tables` (tier 4) | Pasting it into tier 2 |
| A process, pipeline, or mechanism: things happen in order and one feeds the next | `flow` diagram with `steps` | A numbered list when the order *and* the branching matter |
| Who sends what to whom: a protocol, an API call chain, an attack path, a hand-off between teams | `sequence` diagram | A paragraph that names four parties and loses the reader |
| The same system in two states: normal vs. failure, before vs. after a change, with vs. without a fix | `compare` diagram | Two separate diagrams the reader has to diff by eye |
| A concrete example from the source (a prompt, a request, a sentence) where the point is which part matters, and how that shifts between cases | `strip` diagram | Boxes that restate the prose in the abstract |

Rules of thumb:

- **Diagrams** (`flow`, `sequence`, `compare`, `strip`) are for key points that move: a mechanism, an interaction, a change of state, or a concrete example. Choosing, writing, and checking them is covered in `illustration-guide.md`.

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

**`tldr`:** give the point the text was written to make: the conclusion of a report, what happened in a news story, the result of a paper, what the reader must do in a guide. Include the one or two numbers that carry the conclusion, and the direction (better, worse, on track). Do not describe the report ("This report analyzes...").

**`decision`:** one action, phrased as an instruction, naming the thing to act on. If the text supports no action, leave `decision` out rather than inventing one.

**`findings`:** each finding is one sentence that holds without its neighbors. Order them by importance, not by where they appear in the source. Put at most 1 or 2 `inference` findings in tier 1; the rest belong in tier 2 with their evidence.

**`so_what`:** the consequence for the reader (cost, risk, user impact, a deadline), not a restatement of the body.

**`next`:** concrete and small enough to start ("Assign an owner to each of the five endpoints"), not a goal ("Improve performance").

**`summary` on groups:** the group's conclusion in one line, because collapsed groups show only this. "Checkout and inventory miss the SLO; the other four are under 0.3%" beats "Error rates by service".

**`caveats`:** name what is missing and what it affects ("Search numbers for Nov 6 may be low"). Every caveat the source states goes in; add your own when you find a contradiction between sections (`type: "conflict"`).

## Confidence

| Level | Use when |
|---|---|
| `high` | The source states it directly with data, or several independent sections agree |
| `medium` | The data supports it but another explanation is plausible, or it depends on one data point |
| `low` | It is a reasonable reading, but the source gives little direct evidence. Still worth showing, labeled |

When the source itself is uncertain ("estimated", "may"), confidence cannot be higher than the source's.

## Fidelity checklist

Run through this before building:

- Every number in `tldr`, `stats`, `findings`, `insights` appears in the source, or its item has a `derivation`.
- Units and precision match the source (do not turn "0.82%" into "0.8%" or "about 1%").
- Every `fact` has at least one ref, and the referenced section actually says it.
- The source's hedges survive ("estimated", "preliminary", "in this sample").
- Every section and table of the source is in tier 4.
- Contradictions you noticed are in `caveats`, not silently resolved.
