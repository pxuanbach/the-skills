# Changelog

All notable changes to this skill are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/).

## [1.22.0] — 2026-12-24

### Added
- **`re-present`** `1.6.0 → 1.7.0`: `trace` diagram. It follows one input through a process and animates, at every step, what goes in, what works on it, and what comes out. `build.mjs` validates it and checks its text like other diagrams; `snapshot.mjs` captures every state and step.
- **`re-present`**: formulas. `$...$` and `\[...\]` in text and in the source are drawn as MathML at build time, with KaTeX 0.19.1 vendored in `scripts/vendor/` (MIT). Code spans are left alone and pages without formulas are unchanged.

### Changed
- **`re-present`**: the page explains instead of summarizing. A named newcomer as reader and one running example; tier 1 of a research paper is problem, idea, payoff, cost; tier 3 items open in plain words.
- `assets/template.html` is saved with LF line endings; the stray carriage returns made git treat it as binary.

## [1.21.0] — 2026-12-20

### Changed
- **`re-present`** `1.5.0 → 1.6.0`: new look for the page, same data contract. `assets/template.html` is redrawn as a quarterly's plain interior: four cream leaves (the four reading depths) squared on a deep oltremare ground, four colours only (ground, leaf, ink, vermilion), one serif face. The JSON schema, `build.mjs`, the reading depths and time estimates, the fact / inference / assumption marks, ref chips, glossary tooltips, language switch, diagrams and charts all work as before.
  - Frame: the depth rail becomes a margin on the ground (language, the four depths in small caps with minutes, a vermilion spine that follows the scroll), and a vermilion numeral of the depth being read is printed on the ground, cropped by the frame, rising once when the depth changes. The source line moves under the title (no label above the heading). On phones the margin becomes a sticky row of four tabs.
  - Leaves are square and plain with one soft raking shadow, and there is no texture on the page; inside a leaf only hairline and double rules, no nested cards. The next step is set between double rules.
  - Charts and diagrams are redrawn from tints of the same four colours (oltremare, vermilion, ink), with italic labels and 2 to 3 px node corners. Status always carries a word as well as a colour; the old green and amber are gone.
  - Dark theme: a night ground and warm dark leaves instead of an inverted grey page. Print: plain white paper, no ground, no numeral, every section open.
  - Type: EB Garamond (SIL OFL 1.1), latin and vietnamese subsets embedded as base64, so the file still opens offline. The page grows by about 130 KB (the sample is 283 KB). Japanese and other scripts fall back to the system serif, set upright and untracked (`:lang(ja|zh|ko)`). The licence text is `assets/OFL-EBGaramond.txt`, and the page carries the copyright line. Small caps carry labels; table headers stay in ordinary case so units stay readable.
  - Browser surfaces are themed: selection, scrollbars, focus ring, form accent.
- `skills/re-present/DESIGN.md` and `skills/re-present/.impeccable/design.json` describe the new system; `skills/re-present/PRODUCT.md` records the reader and constraints. They are design notes for the template, not part of the skill contract.

## [1.20.0] — 2026-12-20

### Added
- **`re-present`** `1.4.0 → 1.5.0`: multi-language pages. The agent asks which languages to offer when the skill triggers (unless the request names them), and the HTML page has a language switch.
  - Workflow: step 1 asks for the languages (the first is the page's own language, `meta.language`, and the page opens in it); step 4 translates after the claim audit, so only audited claims are translated. Translation rules and a read-through check against the first-language version are in `SKILL.md`.
  - Data: a new top-level `translations` object, keyed by language code. Each value is an object, or `{ "include": "<file>" }`. A translation is laid over the page by position and replaces text only (titles, bodies, captions, chart labels, diagram labels, tier 3 table text, glossary); ids, refs, kinds, numbers, and the verbatim source always come from the page, so tier 4 stays original in every language. `references/data-schema.md` has a "Translations" section with the full list.
  - `scripts/build.mjs --skeleton <code>` prints the translation to fill in: the page's shape, only the translatable fields, the page's text as values, and the glossary entries the page uses. This keeps the translation aligned with the page without copying structure by hand.
  - `scripts/build.mjs` lays each translation over the page and runs the number check (against `--source`), the abbreviation and glossary check, and the bar-chart highlight check on it. It errors on a list of the wrong length, a field of the wrong type, a translation for the page's own language, or a bad language code, and warns about text fields left untranslated, shared-glossary entries still in English, a missing translated glossary, and a language with no labels.
  - `assets/template.html`: a language picker (sidebar on desktop, top bar on phones) that lists each language by its own name. Switching redraws the page in place and keeps the scroll position and open sections; `?lang=<code>` opens a language directly. Japanese UI labels are built in next to English and Vietnamese; any other language takes `meta.labels` in its translation. A new `lang` label names the picker.
  - `scripts/snapshot.mjs` measures a page with translations in every language (`?lang=<code>`), because translated labels change length; PNG names get the language code as a prefix.
  - `references/writing-style.md` gains "Other languages" (the rules hold in every language; a translation follows the audited page, not the source's wording).
  - `examples/`: the Vietnamese sample page gets an English translation (`sample-page.en.json`) and the built page has the switch. `assets/trigger-evals.json`: a multi-language trigger case, a translation-only non-trigger, and output checks for languages.

### Changed
- **`re-present`**: `scripts/build.mjs` is reorganized into functions (checks that do not depend on language, checks on the text a reader sees, run once per language). A page without translations gets the same checks and messages as before, except two new warnings: `meta.language` has no built-in labels and no `meta.labels`, and a bar chart's `highlight` names a label that is not in `data` (it would dim every bar). In a translation the second one is an error.
- **`re-present`**: `SKILL.md` is about 3,400 words, about 450 more than 1.4.0: the language question, the translation step, and one anti-pattern.

## [1.19.0] — 2026-12-19

### Changed
- **`clarify-and-prompt`** `1.3.0 → 1.4.0`: the generated prompt now conveys the idea, not the workspace. Generated prompts sometimes carried what the scan found (file paths, module and table names, stack lists, code-level behaviour) and design details the interviewer invented (column lists, header names, backoff timings, library picks). That detail goes stale, pins the agent to one reading of the code, and turns guesses into requirements.
  - New principle "Idea, not inventory" and a new Phase 4 **Altitude Filter**, run on the draft before printing: keep a detail only if the user decided it or the agent could not recover it by exploring. A table lists what to keep and what to drop; the user's own vocabulary stays; with no workspace to explore, the needed facts stay at idea level; when unsure, omit and add one constraints line telling the agent to follow the codebase's conventions.
  - Scan findings are interview material only: they sharpen questions and check feasibility and are not copied into the prompt.
  - Phase 3 summary gains **Left to the agent**, listing design details deliberately not specified, so the user can pull any back in.
  - `<task>` requirements are written as behaviour in domain words; names, numbers, and formats appear only if the user decided them. Test and lint commands become "the project's existing checks pass".
  - Two new anti-patterns (copying scan findings; designing for the agent). `references/prompt-templates.md` placeholders are now intent slots, with an "Idea level, everywhere" rule; `examples/sample-session.md` prompt rewritten at idea level (no stack, table, field, or header names); `assets/trigger-evals.json` has two new output checks.
  - Consistency pass after a review: the round limits now read "3–5 questions in round 1, at most 3 in round 2" in every file; acceptance criteria name existing checks generically, not exact commands; template placeholders no longer ask for "how this area works", stack, or service and data-store inventories; the one exception for repo facts in `<context>` now requires user confirmation; the sample no longer names headers or adds a secrets-in-logs failure mode the user never stated.

## [1.18.0] — 2026-12-17

### Added
- **`re-present`** `1.3.0 → 1.4.0`: a claim audit step (workflow step 4, before the build). The agent reads the source sections behind each claim in tiers 1 to 3 and gives it a verdict: supported, overstated, mislabeled (`fact` that is an `inference`), wrong ref, or unsupported, then fixes it. This covers what `build.mjs` cannot check: whether a ref really supports its claim, and names, dates, units, and direction of change. The audit is mandatory: `meta.audit` (`claims`, `changed`, optional `note`) is a required field, and `scripts/build.mjs` fails without it, when `claims` is below the number of claims on the page (tldr, findings, insights, tier 3 items and examples), or when `changed` exceeds `claims`. The build cannot verify the audit itself; it only enforces that it was recorded. The hand-over reply reports the result. `examples/sample-page.json` was audited: two claims fixed (an overstated finding, an insight title that left out the second cost driver).

### Changed
- **`re-present`**: `SKILL.md` is 2,957 words: the audit step added about 580 words, and removing text that duplicated the references took out about 200, a net +376 over 1.3.0 (2,581). Text that repeated the references now points to them: the diagram brief and pattern list (step 2.4, canonical in `illustration-guide.md`), the tier 3 example rules (step 2.6, canonical in `representation-guide.md`), the shared-glossary rules (step 4, canonical in `data-schema.md`), the `meta.audit` count rule (canonical in `data-schema.md`), and the confidence and output-language principles. The workflow diagram names step 4 "Audit, build, check", and the audit scope now matches what `build.mjs` counts (tier 3 examples included).
- **`re-present`**: a page JSON saved under 1.3.0 or earlier has no `meta.audit` and no longer builds. Run the claim audit on it, then add the record.

## [1.17.0] — 2026-12-15

### Added
- **`re-present`** `1.2.0 → 1.3.0`: more kinds of motion diagram, and a way to choose between them.
  - `level` gauges: a `flow` step or `compare` state can set `level: { nodeId: 0..1 }`, which draws a bar inside the node (load, queue length, pool in use, time waited against a timeout). In a flow a level stays until a later step changes it; at 0.9 or more, or on a `tone: "bad"` node, the bar is red (green on a `tone: "good"` node). The step caption carries what the gauge shows, since the step list and screen readers do not get the bar. `level: { id: { value, text } }` also prints the value beside the bar ("10/10", "1840 ms"), checked against the source like other numbers. This draws bottlenecks and saturation ("the pool is full while CPU sits idle"), which had no picture before.
  - `blocked: true` on a `flow` or `compare` edge ends the line at a red bar short of its target: a rejected request, a denied access, a forbidden route.
  - `references/illustration-guide.md` section 2b, a visual grammar: eleven patterns (process, interaction, cause and effect, bottleneck, feedback loop, transformation, structure, split or merge, threshold, blocked route, conflict), each mapped to a diagram type, the fields that carry its meaning, and the way it usually fails. One pattern per diagram. Rules adapted from the `diagram-design` skill by Cathryn Lavery (MIT): semantic pattern before visual type, state never by color alone, a count on every queue the text measures, a label on every loop, and the remove test in the verify checklist (7b). The diagram brief (1b) and workflow step 2.4 now name the pattern first.
  - Section 4a is now a table of motions and their meanings (draw-on = something moves, swell = look here, nudge = warning, gauge = load grows or drains, fade = inactive, back arc = return or feedback), plus what is left out on purpose (continuous particle streams, camera zoom, video) and why.
  - `scripts/snapshot.mjs` measures every frame and reports an edge or lane label sitting on a node, two labels overlapping, an arrow passing behind a node it does not join, and a step callout covering a lit node.
  - `scripts/build.mjs` checks `level` ids, values, and text, and `blocked`; it warns when gauges have no `note`, when more than 3 nodes carry gauges, when an edge back to an earlier column has no label, and when a diagram has more than 12 edges.
  - `examples/`: the "four recommendations" group gets a flow of recommendation 1 (temporary result, then webhook) that uses a reply arc and a gauge that prints the report's own 1840 ms against the 2000 ms timeout.

### Changed
- **`re-present`**: motion is calmer. A `tone: "bad"` node no longer shakes (its red outline and its label carry the warning), a node settles in without overshoot, and draw-on, swell, and gauge transitions take at most 0.6 s.

### Fixed
- **`re-present`**: in a `flow` or `compare`, an edge to an earlier column (retry, rollback, reply, feedback loop) and an edge that jumped over a node were drawn straight through the nodes between them, so the arrow and its label were hidden. Back edges now arc under the row of nodes (to their right on phones) and skips arc over it (to their left); an arc takes the other side when a node in its span sits on the preferred one. Several arcs on one side nest, shortest nearest the nodes, so they never cross, and their labels are moved apart when they would touch. The "cycle or feedback loop" row is removed from the guide's list of content that cannot be drawn.
- **`re-present`**: the step callout now anchors on `store` (cylinder) nodes too; before, it fell back to the plain caption below the diagram.

## [1.16.0] — 2026-12-15

### Changed
- **`re-present`** `1.0.0 → 1.2.0`: better handling of technical documents (design docs, architecture, API and protocol specs, RFCs, runbooks, incident reports).
  - Workflow step 2 now scans technical text for data flows, call sequences, status lifecycles, layers, and normal-vs-failure paths, and allows 2 to 5 diagrams for them (was 1 to 3).
  - `flow` nodes gain `shape: "store"` (data store, drawn as a cylinder) and `shape: "external"` (party outside the system); `flow` and `compare` edges gain `style: "dashed"` (async, optional, or return flow) and `sequence` messages gain `style: "dashed"` (reply or async). Data-flow edges label the data that moves.
  - `references/illustration-guide.md` section 5 maps technical content to recipes: data flow, sequence, state machine, architecture layers, and failure-path comparison; entity-relationship models are listed as not drawable yet with a fallback.
  - `flow` and `compare` take `lanes[]`: named bands behind a run of layers (client, services, storage), drawn with the author's labels. A small key explains the cylinder, outside-party, and dashed shapes a diagram uses.
  - Motion refined after the motion-graphics and frontend-design guidance: an active arrow draws on and its new node settles in once; a `bad` node nudges once. Still reader-paced, still no loops, still none under reduced motion.
  - `references/illustration-guide.md` now teaches a diagram design process taken from motion-graphics practice: a brief per diagram (question, dominant idea, hero frame), design the finished picture before the steps, reuse-first recipes, one dominant motif, change one thing per step, caption lands after the part (section 1b); a motion vocabulary mapping each primitive to what it means (4a); structure that carries meaning, read order, and a verify checklist (4, 7b).
  - `flow` steps accept `pulse[]` (up to 2 node ids that swell once as emphasis); the caption now lands just after the part appears.
  - `scripts/snapshot.mjs`: proof snapshots of every diagram step at laptop and phone width, with console-error and overflow checks.
  - `scripts/build.mjs` validates the new `shape`, `style`, and `lanes` values.
  - Tier 3 (details) now answers questions with examples instead of listing terms. Each group is titled as a reader's question, its items are claims with their reason, and `groups[].examples[]` (`{ title?, text, kind?, refs? }`, drawn in a shaded "Example" box) holds 1 or 2 worked cases: quoted from the source (`fact`) or constructed from its own rule (`inference`).
  - Workflow step 2.6 plans tier 3 as questions; new Core principle "Detail answers questions" and an anti-pattern for tier 3 as a glossary; `references/representation-guide.md` gains "Writing tier 3 groups".
  - `scripts/build.mjs` warns on group items without a title, `fact` examples without refs, tier 3 with no examples, 3-to-7 group count, and source sections cited nowhere in tiers 1 to 3 (when they exceed 25% of the source words); it checks numbers in tier 3 items and `fact` examples against the source.

### Fixed
- **`re-present`**: consistency pass.
  - `SKILL.md`: the no-Node fallback escapes `<` as `\u003c` (it said `<`); charts offering a table view exclude `timeline`.
  - `scripts/snapshot.mjs`: finds step controls by class instead of English button text (the Vietnamese label was never matched), steps `compare` and `strip` tabs, and warns when it captures fewer steps than the page lists.
  - `references/illustration-guide.md`: one step limit (3 to 8), state machines no longer listed as undrawable, statuses use plain nodes, section pointers say 7b.
  - `references/data-schema.md`: `meta.labels` lists every label key the template reads (`dgHint`, `dgKeyStore`, `dgKeyExt`, `dgKeyAsync`, `gSrc`, `gFrom`).
  - `assets/trigger-evals.json`: the diagram budget check no longer contradicts the technical-document check.
  - Trimmed content an agent does not need to build a page: `SKILL.md` section "What the page does" and 5 of 8 anti-pattern rows; `illustration-guide.md` section 8 down to 2 rows; `representation-guide.md` "Fidelity checklist" (the build and Core principles cover it). The maintainer section "Extending the template" and the research Sources moved to `notes/re-present-extending-template.md`.
  - Condensed `illustration-guide.md` sections 4a, 5b, 7 and `representation-guide.md` "Wording" (`tldr`, `decision`) to what changes the JSON an agent writes; shortened the file list in `SKILL.md`.
  - `examples/`: `sample-page.html` rebuilt from the current template; the sample's share chart has 5 parts, so the build prints no warning.

## [1.15.0] — 2026-12-15

### Added
- **`re-present`** `1.0.0`: re-present any long or dense text (article, report, paper, documentation, meeting notes, AI output) as a self-contained interactive HTML page, keeping the content and changing how it is laid out and explained. The agent maps the text and writes page JSON; a fixed template renders it, so every page gets the same layout, dark mode, print styles and accessibility.
  - Four reading depths (gist, insights, grouped details, verbatim source) with a reading-depth rail that shows reading time per tier and a "you can stop here" marker.
  - Every claim is marked fact, AI interpretation or assumption (solid, dashed, dotted rule plus a text label) and links to the source section it came from.
  - Charts (`bar`, `share`, `line`, `timeline`) with hover values and a table view; tables with search, sort, column filter and CSV export; glossary tooltips; no network requests.
  - Output language is an option: re-present in any language the user asks for; `en` and `vi` page labels are built in, others via `meta.labels`.
  - `references/writing-style.md`: sentence rules and 18 AI-prose patterns to remove, with English and Vietnamese examples and Vietnamese conventions (when to keep English terms, decimal comma, Sino-Vietnamese padding). Adapted from the `humanizer` skill (MIT) and Wikipedia's "Signs of AI writing"; no runtime dependency on it.
  - Step-through diagrams for key points that move: `flow` (process or pipeline), `sequence` (who sends what to whom), `compare` (the same system in two states), and `strip` (the source's own example text, shaded by where the weight goes, with an optional score-vs-threshold bar). Designed from research on explanatory graphics: the whole picture first with numbered steps, the caption in a callout next to the active part, one short motion cue, and reader-paced steps with no autoplay. Diagrams respect reduced motion, turn vertical on phones, print with every step listed, and have a "show as steps" text view. The build checks every id and weight.
  - `references/illustration-guide.md`: how to turn key points into step-through diagrams, with type selection, recipes, step writing, examples for papers, reports, news, policy, documentation, and business documents, fidelity rules, design principles with sources, anti-patterns, current gaps with fallbacks, and a checklist for adding a new diagram type.
  - Glossary tooltips: every term and abbreviation is mapped across all four tiers with a hover, focus, or tap tooltip (full form, meaning, link to a searchable glossary table). The build reads the shared glossary `assets/glossary.md` (UtilKits Glossary; `--glossary` for another file, `--no-glossary` to skip) and adds the terms the page uses, with their source links. On a page in another language the build lists those terms so the agent translates them into the page glossary. It also warns about any abbreviation left unexplained.
  - `scripts/split-source.mjs` copies the original verbatim into sections and tables with ids, so tier 4 never has to be retyped.
  - `scripts/build.mjs` validates the JSON, checks every ref, warns about numbers in tiers 1-2 that do not appear in the source, and injects the JSON into `assets/template.html`.
  - `references/data-schema.md`, `references/representation-guide.md`, `assets/trigger-evals.json`, and a worked example (`examples/sample-source.md` → `sample-page.json` → `sample-page.html`).

## [1.14.0] — 2026-12-03

### Changed
- **BREAKING — `quality-reviewer` `1.1.0 → 2.0.0` and `security-reviewer` `1.2.0 → 2.0.0`: both skills are now standalone.** They no longer read `wiki/<NNN>-<feature>/plan.md` or `evidence.md`, no longer read `max_review_iterations` from `wiki/registry.yaml`, no longer call `wiki_tool.py sync`/`log`/`status`, and no longer run a Constructor feedback loop. Both review code only: scope comes from a named target (files, directory, branch, PR), else uncommitted changes, else the branch diff against the merge-base, else the skill asks.
- Reports are shown in the conversation and saved only on request (`.quality-review/quality-review.md`, `.security-review/security-review.md`). Report frontmatter is now `title`, `scope`, `status` (dropped `id`, `derived_from`, `iteration`); validators updated to match and now ignore inline `# ...` YAML comments in frontmatter values.
- `quality-reviewer`: findings are classified Required / Suggested; criteria that do not apply are `N/A`; tests are cited only if actually run.
- `security-reviewer`: `scan-plan.json` and `findings.json` move from the wiki feature folder to `.security-review/`; the validator still reads `findings.json` beside the report to enforce triage.
- Removed the SDLC workflow-position flowchart from both skills. README and CLAUDE.md now list them as standalone skills; the RAD pipeline is four skills (`requirement-analyzer`, `user-designer`, `constructor`, `wiki-manager`).

### Fixed
- **`install.sh`**: installing a skill with sub-directories (`references/`, `scripts/`, `examples/`) failed with "File exists" on macOS/Linux, and left a plain text file named `references`. The GitHub tree listing includes directory entries as well as files, and the script downloaded those directory entries as files. It now keeps file entries only, and uses `curl -f` so an HTTP error is never saved as a file. The tree is fetched once per run instead of once per skill, and a visible warning replaces the silent "SKILL.md only" fallback when the listing is unavailable (e.g. API rate limit). `install.ps1` already filtered file entries and is unchanged.

## [1.13.0] — 2026-12-02

### Changed
- **`clarify-and-prompt` `1.2.0 → 1.3.0`**: generated prompts no longer contain an Execution Plan or "Suggested Implementation Steps". The skill's job is to clarify the problem and restate it as a detailed prompt, not to plan the solution. Prompts now use four XML-tagged sections: `<context>` (prose SCQA brief), `<task>` (objective + requirements), `<constraints>` (quantified limits, Non-Goals, failure modes), and a task-dependent fourth section: `<output_format>` when the task returns a report/document with a defined template, or `<acceptance_criteria>` when the task completes a concrete action (never both). Updated `SKILL.md`, all four blueprints in `references/prompt-templates.md`, `examples/sample-session.md`, and `assets/trigger-evals.json`.

## [1.12.0] — 2026-11-19

### Changed
- **`clarify-and-prompt` `1.1.0 → 1.2.0`**: the skill now centres on the real problem instead of the requested solution. Phase 1 names the domain and underlying need, and the workflow asks the user first whether the workspace should be scanned — no project files are read without consent, because the problem may live outside the repo. Interrogation starts with real-problem questions before solution details.
- **Context & Problem Framing is now prose.** Generated prompts describe background, current state, the real problem, and what is at stake in short paragraphs; file trees, entry-point inventories, and code dumps are explicitly discouraged. Concrete paths and identifiers belong in Requirements. Updated `references/prompt-templates.md`, `examples/sample-session.md`, `assets/trigger-evals.json`, and the README description to match.

## [1.11.0] — 2026-11-15

### Changed
- **`review-skill` `1.5.0 → 1.6.0`**: review report is now easier to scan. Verdict, finding counts, and a 3-item "Fix first" list come first; dimensions become a one-line-per-row scoreboard table; findings get IDs (`C1`, `H1`, ...) with one issue line and one fix line; the duplicate "Actionable Recommendations" section is replaced by a short "Fix order". Added explicit verdict rules and presentation rules. The report template and worked example moved to `assets/report-template.md`; Skill Smells and Deployment Readiness moved to `references/smells-and-readiness.md` (progressive disclosure).

### Fixed
- **`review-skill`**: the report template's code fence was never closed, so the Skill Smells section rendered inside the template. Fence now closes properly.

## [1.10.0] — 2026-11-15

### Added
- **`clarify-and-prompt`** `1.1.0`: clarify ambiguous requests using structured thinking frameworks (First Principles, 5 Whys, Jobs-to-be-Done, SCQA + MECE, Pre-mortem Inversion, Socratic Questioning) via bounded questions (3–5 per round, max 2 rounds), synthesize agreed decisions and assumptions, and generate a self-contained task prompt (starts with an Objective, no role/persona, not framed as a session handoff) for an AI agent across Coding, Architecture, Research, or Writing tasks.
  - `references/question-frameworks.md` — Method Router, 5 core problem-clarification frameworks, golden 4-slot question composition template, and domain-specific question banks.
  - `references/prompt-templates.md` — ready-to-fill prompt blueprints embedding SCQA, JTBD, MECE/Socratic criteria, and Pre-mortem guardrails.
  - `examples/sample-session.md` — end-to-end sample clarification and prompt generation session.

## [1.9.0] — 2026-11-03

### Fixed
- **`user-designer` `1.1.0 → 1.2.0`**: DESIGN step no longer invents UI. Step 3 now has a mandatory "Ground in the real codebase" sub-step (explore real screens, components, labels, data shapes before drawing). Mockups (ASCII and HTML companion) require a `Codebase Evidence` section; unmatched elements must be marked `NEW`. `validate_plan_mockup.py` warns when the section is missing.

## [1.8.0] — 2026-10-22

### Added
- **`review-skill` — optional "Content Consistency & Clarity" dimension.** Checks for LLM-confusing passages, internal contradictions, implausible step order, and redundant rules. Reported as an optional row in Dimension Assessments and as an optional checklist item. `version: 1.4.0 → 1.5.0`.

## [1.7.0] — 2026-10-11

### Added
- **`write-paper`** `1.0.0`: plan, draft, revise, and polish scientific papers (ML / CV / graphics conference style). Modes: Plan, Draft, Revise, Final push, Polish. Hard rule: never invent results, numbers, or citations (`[TODO]` placeholders instead).
  - `references/pre-writing-questions.md` — pre-writing questions, Goal → Problem → Solution story, the nugget.
  - `references/section-guides.md` — title, acronym, abstract skeleton, teaser, introduction, method/equations, experiments, related work, figures, conclusion, supplementary/video.
  - `references/style-rules.md` — line-level lint (concision, voice, tense, consistency, citations).
  - `references/latex-and-submission-checklist.md` — LaTeX, bibliography, layout, proofreading, supplementary checklist.
  - `examples/sample-paper-brief.md` — sample Step 1 paper brief.
  - Based on Michael J. Black's essay *Writing a good scientific paper* (paraphrased).

### Fixed
- **`security-reviewer`**: `JS-CMDI` now flags `exec(<variable>)` / `child_process.exec(<variable>)` (previously only string concatenation and template literals); `RegExp.exec()` is not flagged.

### Added (tests)
- **`security-reviewer`**: `scripts/test_scanners.py` and `examples/fixtures/{fastapi,nextjs}` — regression test asserting the expected rules fire.

## [1.6.0] — 2026-10-01

### Added
- **`security-reviewer`**: code-first scanning, stdlib Python only (no external tools required).
  - `scripts/plan_scan.py` — detects Next.js / FastAPI / generic projects (monorepo-aware, manifest + content sniffing), scopes files by `--diff <base-ref>` or `--files`, maps attack-surface hotspots and assigns every vulnerability category a coverage status. Writes `scan-plan.json`.
  - `scripts/run_scan.py` — runs the scanners selected by the plan and writes `findings.json` (stable `F-<hash>` ids, verdict `untriaged`). Optional `npm audit` / `pip-audit` when installed; `--no-deps` skips them.
  - `scripts/scan_python.py` — `ast`-based FastAPI/Python rules: routes without auth dependency (route / router / `include_router` / app level), SQLi, shell injection, eval, pickle/yaml, JWT verification, CORS, debug, TLS, weak hash/random, secrets in logs, HTML responses.
  - `scripts/scan_js.py` — Next.js/JS/TS rules: Server Actions and route handlers without auth, raw SQL, shell, eval, XSS sinks, `NEXT_PUBLIC_` secrets, `jwt.decode`, CORS, TLS, open redirect, SSRF.
  - `scripts/scan_secrets.py` — known key formats, secret assignments, tracked `.env` files; values masked in output.
  - `references/profiles/{nextjs,fastapi,generic}.json`, `references/scanners.json`, `references/scan_profiles.md`, `references/scan_rules.md`. Per-repo overrides via `<target>/.security-reviewer.json`.
- **`security-reviewer`**: finding claims and independent verification (adapted from cloudflare/security-audit-skill), documented in `references/verification.md`.
  - Every high/medium `confirmed` / `needs_validation` finding states **Attacker**, **Entry Point**, **Boundary**, **Impact**; findings without a concrete attacker and impact are rejected.
  - Step 2c: each high/medium finding to be confirmed goes to a fresh verifier sub-agent that tries to disprove it (`upheld` → confirmed, `disproved` → rejected, `unresolved` → needs_validation). Fallback without delegation: separate pass marked `upheld (self)`.
- `notes/security-reviewer-scan-engine.md` — research on alibaba/open-code-review and cloudflare/security-audit-skill, and why the engine is built-in Python instead of Opengrep/Semgrep.

### Changed
- **`security-reviewer`** `1.1.0 → 1.2.0`: Step 1 runs `plan_scan.py` + `run_scan.py`; Step 2 starts with triage of `findings.json` (`confirmed` / `rejected` / `needs_validation`), then a manual audit scoped by hotspots and coverage status. Report template adds `## Automated Scan Triage`.
- `validate_security_review.py` fails when a high/medium finding in `findings.json` has no verdict in the report, a `confirmed` row lacks `Verifier = upheld`, a `PASS` report contains a confirmed high/medium finding, a `FAIL` report lists no actionable finding, or an actionable finding misses a claim field or an `upheld` verification.

## [1.5.0] — 2026-10-01

### Added
- **`wiki-manager`**: `wiki_tool.py new <slug>` (next free `NNN-` folder), `status <id> <draft|in_progress|completed>`, `log "<Agent>" "<msg>"` (append to `wiki/log.md`). `COMPLETE`/`LOG`/`NEW_MODULE` operations documented in SKILL.md.
- **`user-designer`**: `scripts/validate_html_mockup.py` (skeleton, hardcoded hex, external resources, a11y, required states); `validate_design.py --require-approved` gate; `validate_plan_mockup.py` now fails when a `TC-*` case in `design.md` is not mapped in `plan.md`.
- **`requirement-analyzer`**: `## Open Questions` section (required by `validate_requirement.py`) and the Success-vs-Acceptance Criteria note.

### Changed
- All 6 RAD skills bumped `1.0.0 → 1.1.0`.
- `requirement.md` and `design.md` templates default to `status: draft`; they become `approved` only after the user confirms.
- `user-designer`: design approval step (status + Approved UI Summary) before `PLAN`; `PLAN` and `constructor` refuse an unapproved design; mockup step must also read `requirement.md`/`design.md` of semantically related modules.
- `constructor`: reads `SYSTEM.md` (and `DESIGN.md` for UI tasks); stops after `max_review_iterations`.
- `quality-reviewer` / `security-reviewer`: escalate to the user when `max_review_iterations` is exhausted; module marked `completed` after user confirmation; decisions logged.
- Registry `description` minimum is now 100 characters (was 5 words); `lint` enforces it.

### Fixed
- `wiki_tool.py sync` no longer overwrites `project`, `max_review_iterations`, `version` or hand-written descriptions.
- `wiki_tool.py` escapes YAML strings (a `"` in a description no longer corrupts `registry.yaml`) and registers `.html` mockups.
- `Goals`/`Target Users` extraction accepts both bold and plain forms; skill template aligned with `templates.md`.

## [1.4.0] — 2026-09-19

### Changed
- **`review-skill` — structural linter, Skill Smells, Deployment Readiness, Eval split, description length check, ALL-CAPS rule, license field.**
  - Added `scripts/validate_skill.py`: stdlib-only Python linter for the mechanical checks (frontmatter schema, semver, kebab-case name, description length, body word count, credential assignment detection, absolute path detection, ALL-CAPS rationale check, script docstring presence). Matches repo's hand-rolled YAML parser convention.
  - Added Step 0 "Mechanical Linter" to Review Workflow: agent must run `validate_skill.py` before manual review.
  - Added "Skill Smells" section with 6 anti-patterns from Agent Skills cheatsheet (Day3).
  - Added "Deployment Readiness" gate section (7 aspirational deployment checks).
  - Split "Testability & Verification" into 4 failure modes: Trigger, Execution, Regression, Token Budget.
  - Added description length constraint (≤1024 chars YAML, ~50 words target) to Metadata dimension.
  - Added ALL-CAPS imperative rationale check to Instruction Clarity dimension.
  - Added `license: MIT` to frontmatter.
  - Added `--json` flag to `validate_skill.py` for machine-readable output.
  - Bumped `version: 1.3.0 → 1.4.0`.

### Fixed
- `validate_skill.py`: fixed secret detection (was too aggressive, flagged plain-text words like "Token" in prose); fixed `--json` flag parsing; now skips matches inside backtick code spans for ALL-CAPS check.

## [1.4.2] — 2026-09-14

### Changed
- **`read-paper` skill — review-skill Medium fixes 2-5 + docling migration.**
  - **SKILL.md fix (2):** replaced vague "Pass 4 is for the parts that earn their reading time" with four agent-checkable completion criteria (one-sentence contribution, 3-sentence framing, 5-minute explanation, answer to specific question).
  - **SKILL.md fix (3):** split the old combined "user's attention / what they can apply" question into two question-aligned signals that map to `MEMORY.md` calibration signals B (active focus) and C (applicable methods).
  - **SKILL.md fix (4):** added explicit hallucination anti-pattern with a concrete Transformer-example failure mode ("drawing a Mermaid block that resembles a Transformer encoder/decoder without naming the paper's actual modules, then claiming it represents Figure 1").
  - **SKILL.md fix (5):** named the paper in the example file description ("Attention Is All You Need", Vaswani et al., 2017) so it's clear what the example covers.
  - **Tool portability:** swapped `PyMuPDF` for `docling` in the Tool Capability Reference and the Quick-start recipe to match the new primary extraction tool.
- **`references/paper-sources.md` — full rewrite around docling.**
  - Replaced the `PyMuPDF` extraction approach with `docling` (Python API + CLI) as the primary PDF → Markdown tool. Docling preserves layout, handles scanned PDFs via built-in OCR, and outputs structured Markdown suited for downstream PACES analysis.
  - Updated install instructions (`pip install docling`, `uv add docling`, `docling[mac_intel]`), replaced PyMuPDF-specific pitfalls with docling-relevant ones (first-run ML-model download, sandboxed `pip`, large paper slicing), and updated the Quick routing table.
  - Reference: [docling quickstart](https://docling-project.github.io/docling/getting_started/quickstart/).

## [1.4.1] — 2026-09-14

### Changed
- **`read-paper` skill — slop tightening pass** (via Antigravity CLI).
  - Cut 21 instances of filler, repetition, mechanical phrasing, and inverted pitfalls across all 5 files (SKILL.md, references/, examples/).
  - Critical fix: inverted pitfall in `memory-cross-reference.md` (was listing "Skipping basics" as a pitfall title instead of "Re-explaining basics the user already knows").
  - Stripped verbatim copy-pasted Python script block and duplicated `grep` slicing recipes from `paper-sources.md`.
  - Removed scratch-note residue (`> MEMORY.md is your knowledge in the domain/fields...` quote) from `memory-cross-reference.md`.
  - Reframed `MEMORY.md` meaning to match original notes intent: user's domain knowledge profile (existing expertise / active focus / applicable methods), not a generic working-memory notebook.
  - Tightened worked examples and corrected minor grammar (`de-facto` → `de facto`).
- File line counts grew in some places (clarification sub-headings, expanded pitfall tables) but prose density improved — the per-sentence tightening is the actual win, not the line count.

## [1.4.0] — 2026-09-14

### Added
- New **`read-paper`** skill for reading and analyzing a single research paper using the PACES framework (Purpose / Approach / Claims / Evaluation / Synthesis).
- 4-pass reading strategy: title+abstract+figures → intro+conclusion → full body → targeted deep dive.
- Output template with frontmatter (title, description, authors, domain, keywords, arxiv_id, memory_links).
- Default output location: `docs/paper_summary/<slug>_<YYYYMMDD>.md` (Markdown by default, HTML on request).
- Cross-references the user's `MEMORY.md` (or `AGENTS.md` / `CLAUDE.md`) and adds follow-up entries to a reading-list section.
- Supports paper sources: arXiv URL, local PDF, paper title (via Semantic Scholar), screenshot (via OCR).
- 3 reference files: `paces-method.md` (detailed PACES guide with worked examples), `memory-cross-reference.md` (MEMORY.md linking patterns), `paper-sources.md` (arXiv / PDF / OCR recipes). 4-pass reading strategy details (time budget, stop signals) are inlined in SKILL.md to avoid duplication.
- 1 example file: `examples/sample-paces-analysis.md` (worked PACES analysis of "Attention Is All You Need").
- Anti-trigger clause in description to avoid clashing with `research-workflow` (use research-workflow for literature surveys or batch reading, not read-paper).

## [1.3.2] — 2026-09-02

### Added
- Added **OpenCode** support (`~/.config/opencode/skills`) to installer (`install.ps1`, `install.sh`) and skill registration scripts (`register-skills.ps1`, `register-skills.sh`).
- Updated fallback skill lists across installers to include all repository skills (`antigravity-cli`, `init-agents`).

## [1.3.1] — 2026-08-24

### Added
- Added SDLC workflow position flowchart to all 6 RAD skills (`wiki-manager`, `requirement-analyzer`, `user-designer`, `constructor`, `quality-reviewer`, `security-reviewer`) highlighting current node position.

## [1.3.0] — 2026-08-12

### Added
- New `screenshot` skill for capturing web page screenshots
- Stealth mode using `playwright-extra` and `puppeteer-extra-plugin-stealth` to bypass Cloudflare and anti-bot detection
- Three scripts: `screenshot.mjs`, `validate-url.mjs`, `check-deps.mjs`
- Support for multiple output formats: WebP (default), PNG, JPEG
- Viewport-only capture by default (16:9: 1280x720)
- Random browser fingerprints (Chrome, Firefox) to avoid pattern detection
- Automatic `.temp/` folder creation in workspace

### Features
- URL validation with security checks (blocks localhost, private IPs)
- Dependency checker with global install vs npx options
- Cloudflare challenge detection and reporting
- 30s default timeout, configurable via `--timeout`

### Dependencies
- `playwright`
- `playwright-extra`
- `puppeteer-extra-plugin-stealth`

## [1.2.0] — 2026-08-10

### Added
- Initial public release of the `research-workflow` skill
- 12 reference files covering APIs, data-collection patterns, software comparison, single-paper deep-dive, local PDF batch extraction, and elearning reference data
- README with installation instructions for Hermes Agent, Claude Code, Cursor, and generic system-prompt use
- LICENSE (MIT) and this changelog

### Changed
- Restructured repo to multi-skill convention: `skills/research-workflow/SKILL.md` (was `SKILL.md` at root)
- Updated README with full install instructions for Hermes Agent (with symlink recipe), Claude Code, Cursor, and generic use
- **Repo URL changed** — now hosted at `https://github.com/pxuanbach/the-skills` (multi-skill repo), not `research-workflow-skill`

### Changed
- **Generalized skill for non-Hermes agents.** Removed Hermes-specific paths, variable names, and references from `SKILL.md` and reference files. The skill now works across any agent with browser, terminal, file, and delegation tools. Specific changes:
  - `SKILL.md`: pitfall section rewritten to remove Hermes venv paths, sandbox-specific CLI examples, and Hermes-only rendering claims
  - `references/api-tools.md`: script paths generalized; `web_search` note rewritten
  - `references/data-collection-patterns.md`: tool list rephrased as agent-agnostic; `hermes_tools` mention softened to "sometimes exposes helpers"
  - `references/single-paper-deep-dive.md`: PyMuPDF install instructions rewritten for any agent venv
  - `examples/sample-report.md`: footer rephrased
- **README rewritten as a skills index.** Removed all per-skill install instructions and platform-specific setup. The README is now a short index page listing each skill in this repo (llm-wiki-style).

### Notes
- Source: extracted from a working Hermes Agent profile (`researcher`)
- Hermes references that remain (`author: Hermes Agent`, `metadata.hermes` in frontmatter) are credit/metadata only — they do not claim the skill is Hermes-only
- The skill is verified to work in any agentic environment with: `browser_navigate`, `terminal` (curl/python3/uv), `read_file`/`write_file`, `delegate_task`, `execute_code`, `skill_view`

[1.2.0]: https://github.com/pxuanbach/the-skills/releases/tag/v1.2.0
