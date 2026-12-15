---
name: re-present
description: Re-present a long or dense text (article, report, paper, documentation, meeting notes, AI output) as an interactive, self-contained HTML page that is easy to read and absorb, with four reading depths, fact vs AI-interpretation markings, and links from every claim to the original passage. Use when the user finds a text too long or hard to follow and wants it re-presented, explained, or made readable or visual. Do NOT use for critiquing a paper's method (read-paper), gathering new research (research-workflow), or writing new content.
version: 1.3.0
license: MIT
---

# Re-present

Re-present a long text so a person can get its point in one minute and verify it in five. The input is any substantial body of text: a news or magazine article, a report, a research paper, documentation, a policy, meeting notes, or a long AI answer. The output is one HTML file: the reader gets the gist first, can stop at any depth, and can click through to the original passage behind any claim.

The content stays the same; only its presentation and explanation change. The page design is fixed in `assets/template.html`. Your job is the analysis: read the text, decide what matters and what needs explaining, and express it as JSON in the shape `references/data-schema.md` defines. The template renders the JSON. Do not hand-write HTML or CSS for the page, because a fixed template gives every result the same tested layout, dark mode, print styles, and accessibility, whichever agent produced it.

## Core principles

- **Gist first.** Tier 1 must tell the reader what the text says and why it matters in under a minute. If a reader stops there, they still leave with the right understanding.
- **Re-present, do not rewrite the facts.** You may reorder, group, explain, and visualize. You may not add claims the text does not make, except as clearly marked interpretation.
- **Nothing is lost.** The original goes into tier 4 verbatim, split into sections with ids. The upper tiers may leave out detail; the page as a whole keeps everything.
- **No invented numbers.** Every number in tiers 1 and 2 is copied from the text, or computed from it with the method stated in the item's `derivation` field ("sum of the five rows in s6"). Do not round silently or fill in a missing value, because one wrong number makes the reader distrust the whole page.
- **Fact versus interpretation.** Mark every claim as `fact` (the text states it), `inference` (your reading of it) or `assumption`. The page draws them differently (solid, dashed, dotted rule) so the reader knows what to trust.
- **Every claim has a way back.** Findings, insights, and evidence carry `refs` to source section or table ids. A claim with no ref is a claim the reader cannot check.
- **Keep the author's certainty.** If the text hedges ("may", "estimated", "critics say"), the re-presentation hedges too. Set `confidence` honestly; `low` is a useful answer.
- **Detail answers questions.** Tier 3 is for the questions a reader still has after the insights ("How was this measured?", "Why does step 2 follow step 1?"), each answered with its reason and a concrete example. A list of terms with one-line definitions is a glossary, and the reader cannot follow a method from it.
- **Plain sentences.** One idea per sentence, plain verbs, numbers instead of adjectives, and none of the staging and inflation habits of generated prose. A re-presentation that reads like AI text is harder to trust than the original. Follow `references/writing-style.md`.
- **Form follows the content.** Use a chart only when the content is a comparison, a share of a whole, a trend, or a sequence. Otherwise use text or a table. See `references/representation-guide.md`.
- **Output language is an option.** Re-present in the language the user asks for ("re-present in Vietnamese", "bằng tiếng Anh"); if they name none, use the language they write in, even when the source is in another language. Set `meta.language` to its code. `en` and `vi` have built-in page labels; for any other language also fill `meta.labels` (see `references/data-schema.md`) so the whole page reads in that language. Keep code, identifiers, names, and the verbatim source in their original form, because tier 4 is where the reader checks the translation against the original.

## Workflow

```
1. Take in the text    →  2. Map it          →  3. Write the JSON
                                                     │
5. Hand over the page  ←  4. Build and check  ←──────┘
```

### 1. Take in the text

The text can be a file path, pasted text, a page the user fetched, or something produced earlier in the conversation. Read all of it before writing anything. If it is longer than you can hold at once, read it section by section and keep notes in the shape of step 2.

Identify the kind of text, because it decides what tier 1 must deliver:

| Kind | Tier 1 delivers |
|---|---|
| Report, audit, analysis | The conclusion and the decision or action it supports |
| News or magazine article | What happened, to whom, why it matters, and what is still disputed |
| Research paper | The question, the main result, and how strong the evidence is |
| Documentation, guide, policy | What the reader can or must do, and the rules that affect them most |
| Technical document (design doc, architecture, API or protocol spec, RFC, runbook, incident report) | What the system does, its main parts, and the one decision or risk to know. The key points that move become diagrams (see step 2.4) |
| Meeting notes, discussion | Decisions made, open questions, and who owns the next steps |
| Opinion or argument | The thesis, the main supporting points, and the strongest counterpoint mentioned |

Ask one question only if the reader's purpose is unclear and changes the result, for example "Do you need to act on this, or understand it?". Otherwise infer the purpose and state it in `meta.subtitle`.

### 2. Map the text

Build the map before writing any summary:

1. **Split into source sections.** Save the text to a file if it is not one, then run `node <skill-dir>/scripts/split-source.mjs <text-file> <slug>.source.json`. It copies the text verbatim into sections (`s1`, `s2`, ... at each heading) and tables (`tbl1`, ...), and prints their ids and titles for you to cite. Reference the file from the page JSON with `"source": { "include": "<slug>.source.json" }`. This keeps tier 4 exact and saves you retyping the whole text. Without Node, write `source.sections` yourself: copy the text exactly and split text without headings at topic changes.
2. **List the claims.** For each section, note what it claims, the numbers and names behind it, and how certain the author is.
3. **Find the gist.** What single point should the reader leave with? What follows from it for the reader?
4. **Mark the key points that move.** For each, write a diagram brief first (question, dominant idea, hero frame; `references/illustration-guide.md` section 1b), and name its pattern from the visual grammar in section 2b (process, cause and effect, bottleneck, feedback loop, transformation, structure, split or merge, threshold, conflict): the pattern decides the type and the fields that carry the meaning. For each key point, ask whether it is a mechanism (a process or pipeline), an interaction (who sends what to whom), or a change of state (normal vs. failure, before vs. after). Those, and only those, get a `flow`, `sequence`, `compare`, or `strip` diagram; 1 to 3 per page. **For a technical document, scan for data flow (components, data stores, external parties, data passed between them), call sequences, status lifecycles (state machines), layers, and normal-vs-failure paths, and draw each one the text describes: 2 to 5 diagrams.** `references/illustration-guide.md` section 5 maps each to a diagram recipe. When the source gives a concrete example (a prompt, a request, a sentence), prefer showing that example over abstract boxes. Follow `references/illustration-guide.md` to choose the type, write the steps, and keep it faithful.
5. **Find what needs explaining.** Jargon, acronyms, background the author assumes, and steps the author skips. Terms become `glossary` entries (`term`, `full` for an abbreviation, `aliases` for other spellings, `definition`); background and skipped steps go in the `body` text of insights. Define every abbreviation the reader meets in tiers 1 to 3, common ones (AI, API, GPU) included; the build also pulls matching entries from `assets/glossary.md`.
6. **Plan tier 3 as questions.** List what a reader still asks after the insights: how a result was obtained, why one step follows another, what a rule or metric does in a real case, what the terms mean. Make each question a group (3 to 7, not overlapping). Each group gets the answer in claim-titled items that give the reason and what it leads to, plus 1 or 2 examples where the text describes a process, rule, metric, or formula. Take the example from the source first; if it has none, build one from the source's own rule and mark it `inference`. Terms go in `glossary`. Sections that no group needs (references, acknowledgements, boilerplate) stay in tier 4 only. Writing rules: `references/representation-guide.md`, section "Writing tier 3 groups".
7. **Note gaps and conflicts.** Missing data, contradictions between sections, unsupported claims, and estimates presented as facts all go into `caveats`.

### 3. Write the JSON

Fill the schema in `references/data-schema.md`. Budget per tier:

| Tier | Content | Limits |
|---|---|---|
| 1. The gist | `tldr`, optional `decision`, `stats`, `findings`, optional `diagram` | `tldr` 1 to 3 sentences (under 450 characters); at most 4 stats; at most 5 findings; a diagram only when the gist is a mechanism (for a technical document, the overall system flow) |
| 2. Insights | `insights` | 2 to 7 insights; each has a claim as its title, `body`, `so_what`, `evidence` with refs, `confidence`, and an optional `diagram`, `chart`, and `next` |
| 3. Details | `groups`, `caveats`, `glossary` | 3 to 7 groups, each titled as a reader's question, with a one-line `summary` shown while collapsed, `items` that answer it, and 1 to 2 `examples` where the text describes a process, rule, metric, or formula |
| 4. Source | `source.sections`, `source.tables` | Everything from the original, verbatim |

Leave out what does not fit the text: an article with no numbers has no `stats`, and a text that supports no action has no `decision`. Write insight titles as complete claims ("The ban covers resale, not ownership"), not topics ("Scope"). A reader who skims only the titles should still get the story.

Write every visible field by `references/writing-style.md`, then run its self-check before building.

Choose each chart with `references/representation-guide.md`. Use only the chart types the template supports: `bar`, `share`, `line`, `timeline`. Every chart except `timeline` offers a table view.

### 4. Build and check

Save the JSON next to the output, then build:

```bash
node <skill-dir>/scripts/build.mjs <page.json> <out.html> --source <original-text-file> [--glossary <file>] [--no-glossary]
```

The script validates the JSON and checks that every ref exists. With `--source` it also warns about any number in tiers 1 and 2 that does not appear in the original, and about tier 4 paragraphs that are not verbatim copies. It writes the page only when there are no errors.

The build also reads the shared glossary `assets/glossary.md` and adds the entries this page uses, with their source links; the page's own entries win. `--glossary <file>` reads another file in the same format; `--no-glossary` skips it. The shared glossary is about AI agents and software and is written in English. **On a page in another language, translate what it pulls in:** the build lists those terms in a warning; copy each into the page's `glossary` with `definition` translated, keeping `term`, `full`, `sources`, and `from`, and rebuild. The page's entry then replaces the English one and the source links and credit stay. If an entry matches the wrong sense, define the term for this text instead, or list it in `meta.glossaryExclude`. The build then warns about any abbreviation in tiers 1 to 3 that still has no entry.

- **Fix every error.** Then read each warning. A number you computed (a count, sum, or share) needs a `derivation` on its item; any other unmatched number, or a paraphrased source paragraph, is a fidelity bug, so correct it.
- **Without Node:** copy `assets/template.html` and replace the literal `/*REPORT_DATA*/` with the JSON. Escape every `<` in the JSON as `\u003c` first (and U+2028 and U+2029 as `\u2028` and `\u2029`), so the text cannot close the `<script>` block. In this case, check the refs and numbers by hand against the rules above.

For diagrams, run `node <skill-dir>/scripts/snapshot.mjs <out.html>`. Fix every collision it reports (a label on a node, two labels on each other, an arrow passing behind a node it does not join, a callout over the part it explains), then look at the PNGs it writes (whole picture and each step, laptop and phone width), using the checklist in `references/illustration-guide.md` section 7b. If you can open a browser, open the page and check it: no console errors, the tier 1 box readable without scrolling on a laptop screen, and chart labels not colliding.

### 5. Hand over the page

Default output location: `.temp/re-present/<slug>.html`, with `<slug>.json` next to it so the page can be revised later. Use another path if the user names one. If the workspace is a git repository and `.temp/` is not ignored, tell the user, because the page contains the full original text and may not belong in version control.

Reply with the file path, the one-sentence `tldr`, and the number of caveats found. Do not paste the page content back into the chat, because the page is the deliverable.

To revise, edit the saved JSON and rebuild. Do not edit the generated HTML.

## Anti-patterns

| Anti-pattern | Why it fails | Do instead |
|---|---|---|
| Summarizing section by section in the original order | Keeps the author's structure, so the reader still has to find the point | Lead with the gist, then group by what the reader needs |
| A chart for every number | Charts cost attention; one number is a stat, two numbers are a sentence | Use `references/representation-guide.md` |
| Tier 3 as a glossary: items named after terms, defined in one line | Reads as keywords; the reader still cannot follow the method or see why it works | Title the group as a question, state each item as a claim with its reason, add an example, move definitions to `glossary` |
| Taking sides on a disputed claim | Re-presenting is not judging; the reader loses the author's framing | Show each side's claim with its source; note the dispute in `caveats` |

## References and assets

- `references/data-schema.md`: the page JSON, field by field.
- `references/writing-style.md`: sentence rules, AI-prose patterns (English and Vietnamese), self-check.
- `references/representation-guide.md`: text, stat, table, or chart; wording of titles, findings, caveats.
- `references/illustration-guide.md`: when and how to draw a step-through diagram.
- `assets/template.html`: the page. It renders whatever is in its `#report-data` JSON block.
- `assets/glossary.md`: the shared glossary (UtilKits Glossary, a Markdown table of term, definition, and sources). To update it, download `https://www.util-kits.io.vn/api/glossary/file/en/all.cite.md` over this file.
- `scripts/split-source.mjs`, `scripts/build.mjs`, `scripts/snapshot.mjs`: split the original into tier 4, validate and build, and snapshot diagrams (needs Playwright; skips without it).
- `examples/`: a long fictional API performance report (`sample-source.md`), its JSON, and the built page.
- `assets/trigger-evals.json`: trigger cases and output checks for this skill.
