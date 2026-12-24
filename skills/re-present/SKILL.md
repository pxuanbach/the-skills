---
name: re-present
description: Re-present a long or dense text (article, report, paper, documentation, meeting notes, AI output) as an interactive, self-contained HTML page that is easy to read and absorb, with four reading depths, fact vs AI-interpretation markings, links from every claim to the original passage, and a language switch when the user wants the page in more than one language. Use when the user finds a text too long or hard to follow and wants it re-presented, explained, or made readable or visual. Do NOT use for critiquing a paper's method (read-paper), gathering new research (research-workflow), writing new content, or translating a text without re-presenting it.
version: 1.7.0
license: MIT
---

# Re-present

Re-present a long text so a person can get its point in one minute and verify it in five. The input is any substantial body of text: a news or magazine article, a report, a research paper, documentation, a policy, meeting notes, or a long AI answer. The output is one HTML file: the reader gets the gist first, can stop at any depth, and can click through to the original passage behind any claim.

The content stays the same; only its presentation and explanation change. The page can carry several languages, and the reader switches between them on the page. The page design is fixed in `assets/template.html`. Your job is the analysis: read the text, decide what matters and what needs explaining, and express it as JSON in the shape `references/data-schema.md` defines. The template renders the JSON. Do not hand-write HTML or CSS for the page, because a fixed template gives every result the same tested layout, dark mode, print styles, and accessibility, whichever agent produced it.

## Core principles

- **Explain, do not summarize.** The job is to make the text easier to read and to picture than the original. A shorter version in the author's vocabulary has not done it. Write for a named reader who is new to the field (default: a capable person who uses the thing and has never built it), say the problem before the method and the everyday word before the term, and follow one running example from the top of the page to the bottom.
- **Gist first.** Tier 1 must tell the reader what the text says and why it matters in under a minute. If a reader stops there, they still leave with the right understanding.
- **Re-present, do not rewrite the facts.** You may reorder, group, explain, and visualize. You may not add claims the text does not make, except as clearly marked interpretation.
- **Nothing is lost.** The original goes into tier 4 verbatim, split into sections with ids. The upper tiers may leave out detail; the page as a whole keeps everything.
- **No invented numbers.** Every number in tiers 1 and 2 is copied from the text, or computed from it with the method stated in the item's `derivation` field ("sum of the five rows in s6"). Do not round silently or fill in a missing value, because one wrong number makes the reader distrust the whole page.
- **Fact versus interpretation.** Mark every claim as `fact` (the text states it), `inference` (your reading of it) or `assumption`. The page draws them differently (solid, dashed, dotted rule) so the reader knows what to trust.
- **Every claim has a way back.** Findings, insights, and evidence carry `refs` to source section or table ids. A claim with no ref is a claim the reader cannot check. A ref is only worth something if the passage it names says the claim, so every claim is audited against it before the build (step 4).
- **Keep the author's certainty.** If the text hedges ("may", "estimated", "critics say"), the re-presentation hedges too. Set `confidence` by the table in `references/representation-guide.md`; `low` is a useful answer.
- **Detail answers questions.** Tier 3 is for the questions a reader still has after the insights ("How was this measured?", "Why does step 2 follow step 1?"), each answered with its reason and a concrete example. A list of terms with one-line definitions is a glossary, and the reader cannot follow a method from it.
- **Plain sentences.** One idea per sentence, plain verbs, numbers instead of adjectives, and none of the staging and inflation habits of generated prose. A re-presentation that reads like AI text is harder to trust than the original. Follow `references/writing-style.md`.
- **Form follows the content.** Use a chart only when the content is a comparison, a share of a whole, a trend, or a sequence. Otherwise use text or a table. See `references/representation-guide.md`.
- **Languages are chosen up front.** Step 1 asks which languages the page offers. The first is the language you write the analysis in (`meta.language`) and the page opens in; every other language is a translation of that audited page. A translation changes the words, not the claims: same numbers, same hedges, same refs. Keep code, identifiers, names, and the verbatim source in their original form, because tier 4 is where the reader checks any language against the original.

## Workflow

```
1. Take in the text    →  2. Map it          →  3. Write the JSON
   + choose languages                                │
5. Hand over the page  ←  4. Audit, translate,  ←────┘
                             build, check
```

### 1. Take in the text

**Choose the languages first**, unless the request already names them. Ask which languages the page should offer: suggest the language the request is written in plus English, and let the user add any other (Vietnamese, Japanese, ...). Use your agent's multiple-choice question if it has one, and put the purpose question below in the same message. The first language is the page's own and the others are translations (step 4). If you cannot ask, use the language the user writes in, even when the source is in another language.

The text can be a file path, pasted text, a page the user fetched, or something produced earlier in the conversation. Read all of it before writing anything. If it is longer than you can hold at once, read it section by section and keep notes in the shape of step 2.

Identify the kind of text, because it decides what tier 1 must deliver:

| Kind | Tier 1 delivers |
|---|---|
| Report, audit, analysis | The conclusion and the decision or action it supports |
| News or magazine article | What happened, to whom, why it matters, and what is still disputed |
| Research paper | The problem in the reader's words, the idea, what it gets them, and what it costs. How strong the evidence is belongs in tier 2 and `caveats` |
| Documentation, guide, policy | What the reader can or must do, and the rules that affect them most |
| Technical document (design doc, architecture, API or protocol spec, RFC, runbook, incident report) | What the system does, its main parts, and the one decision or risk to know. The key points that move become diagrams (see step 2.4) |
| Meeting notes, discussion | Decisions made, open questions, and who owns the next steps |
| Opinion or argument | The thesis, the main supporting points, and the strongest counterpoint mentioned |

Ask about the purpose only if it is unclear and changes the result, for example "Do you need to act on this, or understand it?". Otherwise infer the purpose and state it in `meta.subtitle`.

**Fix the reader and the running example before writing.** Name who the page is for in `meta.subtitle` ("explained for people who use AI models and have never trained one"). Pick one concrete case the reader already understands (a sentence to finish, a school math problem, an order in a shop) and reuse it in the insights, the examples, and the diagrams. Take it from the source when the source has a good one. An example you make up is labelled as an illustration, and it must not invent results, such as the model's draft answer after each step.

### 2. Map the text

Build the map before writing any summary:

1. **Split into source sections.** Save the text to a file if it is not one, then run `node <skill-dir>/scripts/split-source.mjs <text-file> <slug>.source.json`. It copies the text verbatim into sections (`s1`, `s2`, ... at each heading) and tables (`tbl1`, ...), and prints their ids and titles for you to cite. Reference the file from the page JSON with `"source": { "include": "<slug>.source.json" }`. This keeps tier 4 exact and saves you retyping the whole text. Without Node, write `source.sections` yourself: copy the text exactly and split text without headings at topic changes.
2. **List the claims.** For each section, note what it claims, the numbers and names behind it, and how certain the author is.
3. **Find the gist.** What single point should the reader leave with? What follows from it for the reader?
4. **Mark the key points that move.** A key point that is a mechanism, an interaction (who sends what to whom), or a change of state (normal vs. failure, before vs. after) gets a diagram, and only those do: 1 to 3 per page. **When something goes in and is transformed step by step, use a `trace`:** a motion diagram that follows one piece of data and shows, at every step, what goes in, what works on it, and what comes out. It is the default for "how does X work". Use `flow` for structure and routes, `sequence` for messages between parties, `compare` for two states, `strip` for a quoted example. **For a technical document, draw each data flow, call sequence, status lifecycle, layer structure, and normal-vs-failure path the text describes: 2 to 5 diagrams.** For each diagram, write the brief first and name its pattern (`references/illustration-guide.md`, sections 1b and 2b), then choose the type and write the steps as sections 2 to 4 of that guide say (section 5 for a technical document), and keep the diagram faithful by its section 6. A hand-built symbolic scene (section 10, at most 2 per page) is for a change of shape that a `trace` cannot draw.
5. **Find what needs explaining.** Jargon, acronyms, background the author assumes, and steps the author skips. Terms become `glossary` entries (`references/data-schema.md`, section Term); background and skipped steps go in the `body` text of insights. Define every abbreviation the reader meets in tiers 1 to 3, common ones (AI, API, GPU) included.
6. **Plan tier 3 as questions.** List what a reader still asks after the insights (how a result was obtained, why one step follows another, what a rule or metric does in a real case) and make each question a group (3 to 7, not overlapping). Sections that no group needs (references, acknowledgements, boilerplate) stay in tier 4 only. How to write the items and the examples: `references/representation-guide.md`, section "Writing tier 3 groups".
7. **Note gaps and conflicts.** Missing data, contradictions between sections, unsupported claims, and estimates presented as facts all go into `caveats`.

### 3. Write the JSON

Write it in the first language. Fill the schema in `references/data-schema.md`. Budget per tier:

| Tier | Content | Limits |
|---|---|---|
| 1. The gist | `tldr`, optional `decision`, `stats`, `findings`, optional `diagram` | `tldr` 1 to 3 sentences (under 450 characters); at most 4 stats; at most 5 findings; a diagram only when the gist is a mechanism (for a technical document, the overall system flow) |
| 2. Insights | `insights` | 2 to 7 insights; each has a claim as its title, `body`, `so_what`, `evidence` with refs, `confidence` (set by the table in `references/representation-guide.md`), and an optional `diagram`, `chart`, and `next` |
| 3. Details | `groups`, `caveats`, `glossary` | 3 to 7 groups, each titled as a reader's question, with a one-line `summary` shown while collapsed, `items` that answer it, and 1 to 2 `examples` where the text describes a process, rule, metric, or formula (see step 2.6). Each item and evidence line opens in plain words; the technical statement follows |
| 4. Source | `source.sections`, `source.tables` | Everything from the original, verbatim |

Leave out what does not fit the text: an article with no numbers has no `stats`, and a text that supports no action has no `decision`. Write insight titles as complete claims ("The ban covers resale, not ownership"), not topics ("Scope"). A reader who skims only the titles should still get the story.

Write every visible field by `references/writing-style.md`, then run its self-check before building.

**Formulas** are written as `$...$` (inline) or `\[...\]` (on its own line) in LaTeX, in text, body, and caption fields and in the source; the build draws them. Do not put a formula in backticks: it shows as code. Backticks are for code, identifiers, and model names.

Choose each chart with `references/representation-guide.md`. Use only the chart types the template supports: `bar`, `share`, `line`, `timeline`. Every chart except `timeline` offers a table view.

### 4. Audit the claims, translate, build, and check

**Claim audit (mandatory, before building).** The build refuses to write the page until the audit is recorded in `meta.audit` (item 6 of the list below). The build checks that refs exist and numbers appear in the source; it cannot tell whether a ref actually supports its claim. You do that, claim by claim:

1. List every claim in tiers 1 to 3: the `tldr`, each `finding`, each `insight` (title and `body`), each tier 3 item, and each tier 3 example. These are the claims the build counts. Also check the `decision` and every diagram step caption, which restate a claim from this list; they are not counted separately.
2. For each, open the source sections named in its `refs` or `evidence` and read them. Do not judge from memory of the text. A claim with no refs: find the passage yourself and add the ref (or treat it as unsupported if there is none). For the `tldr`, which has no refs, check each part against the section behind the finding or insight that carries it.
3. Give each claim one verdict and act on it:

| Verdict | Test | Action |
|---|---|---|
| Supported | The cited passage says it, with the same subject, number, date, scope, and strength | Keep |
| Overstated | The passage says less: "may" became "does", "some" became "all", a correlation became a cause, an estimate became a measurement | Reword to the author's strength; for an insight, also lower `confidence` |
| Mislabeled | Marked `fact`, but it is your reading of the passage | Change `kind` to `inference` (or `assumption` if the text does not say it at all) |
| Wrong ref | True, but the cited section does not say it | Fix the `refs` to the section that does |
| Unsupported | No passage says it | Delete it, or keep it as `assumption` with the reason in the body, and add it to `caveats` |

4. Check the same for a `tldr` or `decision` that combines several claims: every part must pass on its own.
5. Check mixed-up details the number check cannot catch: names, dates, units, who did what to whom, and the direction of a change.
6. Record the result in `meta.audit` (fields and the minimum `claims`: `references/data-schema.md`, section meta): `"meta": { "audit": { "claims": 42, "changed": 5, "note": "2 reworded, 2 relabeled as inference, 1 ref fixed" } }`. Text you reworded during the audit goes through the writing-style self-check again. The build cannot tell whether you really read the sources, so do not fill in numbers you have not earned: a page whose audit was skipped is not finished.

**Translations (when the page has more than one language).** Translate after the audit, so no unaudited claim is copied into another language. For each other language `<code>` (`vi`, `ja`, `pt-BR`):

1. `node <skill-dir>/scripts/build.mjs <page.json> --skeleton <code> > <slug>.<code>.json` prints what a translation may hold, in the page's shape, with the first language's text as values. It includes the glossary entries the page uses. Replace each value with its translation and keep every list's length and order.
2. Add `"translations": { "<code>": { "include": "<slug>.<code>.json" } }` to the page JSON.
3. Translate; do not rewrite. Keep every number (written the way that language writes it), every hedge, and every name. Use one term for one thing across the page. A bar chart's `highlight` must match its translated `data` labels. `glossary` entries keep `term` as the text shows it and get a translated `definition`. A language other than `en`, `vi`, `ja` needs `meta.labels` in its translation. Tier 4 stays original. Writing rules apply in every language (`references/writing-style.md`, "Other languages").
4. Read each translated claim next to its first-language version: numbers, names, hedges, direction of change. A translation that sounds more certain than the original is an overstated claim.

Then save the JSON next to the output and build:

```bash
node <skill-dir>/scripts/build.mjs <page.json> <out.html> --source <original-text-file> [--glossary <file>] [--no-glossary]
```

The script validates the JSON, requires the claim audit record, and checks that every ref exists. It lays each translation over the page and runs the number and abbreviation checks on it too, and lists text fields a translation left out. With `--source` it also warns about any number in tiers 1 and 2 that does not appear in the original, and about tier 4 paragraphs that are not verbatim copies. It writes the page only when there are no errors.

The build also adds the entries this page uses from the shared glossary `assets/glossary.md`, with their source links (rules: `references/data-schema.md`, section Term). `--glossary <file>` reads another file in the same format; `--no-glossary` skips it. The shared glossary is written in English, so **on a page in another language, and in each translation, translate what it pulls in:** the build lists those terms in a warning; copy each into the page's `glossary` (or `translations.<code>.glossary`) with `definition` translated, keeping `term`, `full`, `sources`, and `from`, and rebuild. The page's entry then replaces the English one and the source links and credit stay. The build then warns about any abbreviation in tiers 1 to 3 that still has no entry.

- **Fix every error.** Then read each warning. A number you computed (a count, sum, or share) needs a `derivation` on its item; any other unmatched number, or a paraphrased source paragraph, is a fidelity bug, so correct it.
- **Without Node:** copy `assets/template.html` and replace the literal `/*REPORT_DATA*/` with the JSON. Escape every `<` in the JSON as `\u003c` first (and U+2028 and U+2029 as `\u2028` and `\u2029`), so the text cannot close the `<script>` block. Put each translation inline in `translations`: the template does not read `include`. Without the build, nothing enforces the rules above: check the refs and numbers by hand, run the claim audit, and still record `meta.audit`.

For diagrams, run `node <skill-dir>/scripts/snapshot.mjs <out.html>`. Fix every collision it reports (a label on a node, two labels on each other, an arrow passing behind a node it does not join, a callout over the part it explains), then look at the PNGs it writes (whole picture and each step, laptop and phone width), using the checklist in `references/illustration-guide.md` section 7b. If you can open a browser, open the page and check it: no console errors, the tier 1 box readable without scrolling on a laptop screen, and chart labels not colliding.

### 5. Hand over the page

Default output location: `.temp/re-present/<slug>.html`, with `<slug>.json` next to it so the page can be revised later. Use another path if the user names one. If the workspace is a git repository and `.temp/` is not ignored, tell the user, because the page contains the full original text and may not belong in version control.

Reply with the file path, the languages on the page, the one-sentence `tldr`, the number of caveats found, and the audit result (`claims` audited, `changed`). Do not paste the page content back into the chat, because the page is the deliverable.

To revise, edit the saved JSON (and the translation files) and rebuild. Do not edit the generated HTML. A change to the first language's text needs the same change in each translation; the build lists the fields still missing. A JSON saved before version 1.4.0 has no `meta.audit` and fails to build: run the claim audit on it first, then add the record.

## Anti-patterns

| Anti-pattern | Why it fails | Do instead |
|---|---|---|
| Summarizing section by section in the original order | Keeps the author's structure, so the reader still has to find the point | Lead with the gist, then group by what the reader needs |
| An abstract in shorter words | Same terms, same order of ideas, nothing to picture; only someone who could read the original can read it | Start from the reader's problem, keep one running example, show data changing in a `trace` |
| Formulas typed as code (`s_{i-1}`) | The reader sees markup, not mathematics | Write them as `$...$` |
| A chart for every number | Charts cost attention; one number is a stat, two numbers are a sentence | Use `references/representation-guide.md` |
| Tier 3 as a glossary: items named after terms, defined in one line | Reads as keywords; the reader still cannot follow the method or see why it works | Title the group as a question, state each item as a claim with its reason, add an example, move definitions to `glossary` |
| Writing each language as its own analysis | The languages drift apart: different findings, different strength | Audit the first language, then translate it field by field |
| Taking sides on a disputed claim | Re-presenting is not judging; the reader loses the author's framing | Show each side's claim with its source; note the dispute in `caveats` |

## References and assets

- `references/data-schema.md`: the page JSON, field by field.
- `references/writing-style.md`: sentence rules, AI-prose patterns (English and Vietnamese), self-check.
- `references/representation-guide.md`: text, stat, table, or chart; wording of titles, findings, caveats.
- `references/illustration-guide.md`: when and how to draw a diagram, including the `trace` motion diagram (section 3) and a hand-built symbolic motion scene (section 10).
- `assets/template.html`: the page. It renders whatever is in its `#report-data` JSON block.
- `assets/glossary.md`: the shared glossary (UtilKits Glossary, a Markdown table of term, definition, and sources). To update it, download `https://www.util-kits.io.vn/api/glossary/file/en/all.cite.md` over this file.
- `scripts/split-source.mjs`, `scripts/build.mjs`, `scripts/snapshot.mjs`: split the original into tier 4, validate and build (`--skeleton <code>` prints a translation to fill in), and snapshot diagrams (needs Playwright; skips without it).
- `scripts/vendor/katex.cjs`: KaTeX 0.19.1 (MIT, `katex-LICENSE.txt`), used only at build time to turn formulas into MathML. The page loads nothing extra.
- `examples/`: a long fictional API performance report (`sample-source.md`), its JSON in Vietnamese plus an English translation (`sample-page.en.json`), and the built page with a language switch.
- `assets/trigger-evals.json`: trigger cases and output checks for this skill.
