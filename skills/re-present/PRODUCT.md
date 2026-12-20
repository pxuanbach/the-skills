# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack
Existing: one self-contained HTML file, `skills/re-present/assets/template.html`, with inline CSS and vanilla JS (no framework, no network, no build step). It renders a JSON block (`#report-data`) written by an AI agent. Output must keep working over `file://`.

## Users
Someone who has been handed a long, dense text (report, paper, design doc, policy, meeting notes, or a long AI answer) and needs its point fast, then needs to check that the point is true. They skim first (a minute, often on a phone or at a desk) and verify second (jump from a claim to the original passage). Pages are often forwarded to a manager or teammate who has not read the source. Pages are produced by AI agents; the reader never touches the JSON.

## Product Purpose
`re-present` is an agent skill that turns a long text into one interactive HTML page: the reader gets the gist in a minute and can verify it in five. Success is a reader who leaves with the right understanding and can see, for any claim, whether the text said it or the AI inferred it, and click through to the passage behind it.

## Positioning
The page separates what the source states from what the AI reads into it, and ties every claim to its original passage, in a fixed, tested template that every agent fills the same way. A generic summary or a chat answer cannot show provenance or let the reader choose their depth.

## Operating Context
- The page is read on laptop and phone, in light or dark, and is printed or saved as PDF (all sections open).
- Content is arbitrary: any topic, any length, in one or several languages switchable on the page (English, Vietnamese, Japanese labels built in; others via `meta.labels`).
- The agent supplies JSON only; the template is the single source of layout, charts (bar, share, line, timeline), step-through diagrams (flow, sequence, compare, strip), tables, glossary tooltips and the language picker.

## Capabilities and Constraints
- Four reading depths with time estimates: The gist, Insights, Details, Source (tier 4 is the verbatim original, always in the original language).
- Every claim is marked `fact`, `inference` or `assumption`; insights carry a confidence level; refs link to source sections and tables.
- Terms and abbreviations get hover/focus tooltips from the page glossary.
- The JSON data contract (`references/data-schema.md`) and the build script's checks do not change in a visual redesign.
- Self-contained and offline: no external fonts, scripts, images or CDNs.
- Must stay accessible: keyboard operable, readable by screen readers (diagrams have a steps-list alternative), respects reduced motion and forced colors, prints cleanly.

## Brand Commitments
None beyond the product name `re-present`. The user confirmed these must stay: the four reading depths with time estimates, and the fact / inference / assumption markings (solid, dashed, dotted).

## Evidence on Hand
`skills/re-present/examples/sample-page.html` (Vietnamese with an English translation) is a fully built page with charts, a sequence diagram, a flow diagram, a table and a glossary. `skills/re-present/examples/sample-source.md` is its fictional source. No user research or analytics exist.

## Product Principles
1. Gist first: a reader who stops after the first screen still leaves with the right understanding.
2. Provenance is visible: the difference between source and interpretation is never decoration, always legible.
3. The reader sets the depth and the pace; nothing starts or moves without them.
4. Content decides the form; a chart or diagram appears only when it explains.
5. The template is the same for every agent and every text, so it must hold up for any length and any language.

## Accessibility & Inclusion
Keyboard and screen-reader use, reduced motion, forced colors, dark and light, print, phone width, and non-Latin scripts (Vietnamese diacritics, Japanese) without layout breakage.
