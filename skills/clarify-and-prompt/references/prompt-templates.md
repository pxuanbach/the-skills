# Prompt Blueprints

Use these templates during **Phase 4 (Prompt Generation)**. Every blueprint has the same four XML-tagged sections, in this order: `<context>`, `<task>`, `<constraints>`, and a fourth that depends on the task: `<output_format>` when the agent must return a report or document with a defined shape (Templates 2–4), or `<acceptance_criteria>` when the agent must complete a concrete action (Template 1). Never include both. They embed the outputs of our clarification frameworks (**SCQA** context, **JTBD** objective, **MECE + Socratic** quantified requirements, and **Pre-mortem** guardrails). Adapt wording to the user's language while keeping the structure strict, concrete, and self-contained.

Rules that apply to every blueprint:

- **A fresh task brief, addressed to the agent.** Define no role or persona and never refer to a prior session or conversation.
- **No execution plan.** The prompt states the problem, the outcome, the limits, and the deliverable. It never lists implementation steps or a "suggested approach"; the agent decides how.
- **`<context>` is prose.** Short, readable paragraphs (background, current state, real problem, why now), not a bullet list of files, entry points, or code. When the target is a repository, point the agent at it in one sentence and let it explore.
- **Idea level, everywhere.** Every section states what and why, never where and how. No paths, module/table/field/endpoint names, stack inventories, or schemas read from a scan, and no design details (column lists, header names, timings, libraries) the user did not decide. A name or number appears only when the user decided it or the outcome breaks without it. Run the Altitude Filter in `SKILL.md` on the draft before printing.
- **Placeholders are intent slots.** Fill each `<...>` with behaviour in the domain's words. If the only thing you can put there is something the agent could read from the repo, delete the line.
- **Section mapping.** `<task>` = Objective + functional requirements. `<constraints>` = quantified limits + Non-Goals + failure modes. `<output_format>` = template of the report to return; `<acceptance_criteria>` = checkable conditions proving the action is done.

---

## Template 1: Coding / Implementation Agent Prompt

Use for feature implementation, refactoring, or bug fixes to a coding agent.

````markdown
<context>
**Background.** `<2–4 sentences: what the project is, who uses it, and what this area is for.>`

**Current state.** `<One short paragraph on what exists today and where it stops, in plain language.>`

**The real problem.** `<One short paragraph naming the underlying need, friction, or failure — not the requested feature.>`

**Why now / what is at stake.** `<Consequence of leaving it, plus any constraints the user stated that the solution must respect.>`

The work is in `<project/repo name>`. Explore it directly and follow its existing conventions.
</context>

<task>
In `<project/repo name>`, when `<trigger/situation>`, the system must `<capability/action>` so that `<expected outcome/value>`.

Requirements:
1. **Trigger & input:** `<What starts it and what information it works from, in plain words>`
2. **Behaviour & state:** `<What must happen, and what must be remembered afterwards>`
3. **Edge cases & errors:** `<Behaviour on timeout, invalid input, or empty state; numbers only if the user set them>`
</task>

<constraints>
- **Performance / SLA:** `<Quantified metrics the user set, e.g., p95 < 200ms>`
- **Stack & conventions:** `<Only what the user requires, e.g., "no new external packages". Otherwise: follow the existing stack and conventions>`
- **Non-Goals (do NOT do):** `<e.g., Do not refactor unrelated modules; do not alter existing public API signatures>`
- **Failure modes to prevent:** `<e.g., N+1 queries; partial writes without transaction rollback; new external packages>`
</constraints>

<acceptance_criteria>
- [ ] `<Testable happy-path condition>`
- [ ] `<Testable edge-case/failure-mode condition>`
- [ ] The project's existing tests and checks pass.
</acceptance_criteria>
````

---

## Template 2: Architecture / System Design Agent Prompt

Use for system design, technical RFCs, database schema design, or API specification tasks.

````markdown
<context>
**Background.** `<2–4 sentences: the product, its users, and the shape of the current system.>`

**Current state.** `<One short paragraph on what the system does today and where it stops, in plain language, without service or data-store inventories.>`

**The real problem.** `<One short paragraph naming the bottleneck or structural limit, not the proposed design.>`

**Why now / what is at stake.** `<What changes if the system is not redesigned.>`
</context>

<task>
Design `<system/feature name>` and produce a concrete technical specification ready for engineering implementation.

The design must provide (MECE):
1. `<Data & storage capability>`
2. `<Processing & integration capability>`
3. `<Security & observability capability>`
</task>

<constraints>
- **Primary trade-off priority:** `<e.g., Operational simplicity > low latency > strict consistency>`
- **Hard constraints:** `<e.g., Must run on existing PostgreSQL + Redis stack; no new cloud vendors>`
- **Out of scope:** `<What the design must not cover>`
- **Worst-case failure modes to design against:** `<e.g., Duplicate event processing, split-brain state, cascading downstream failure>`
</constraints>

<output_format>
A Markdown specification with these sections:
1. **Architecture Overview:** High-level component diagram (Mermaid) and end-to-end data flow narrative.
2. **Data Model / Schema:** Concrete table definitions, indexes, partitioning, and state transitions.
3. **API / Interface Contracts:** Endpoints, request/response payloads, idempotency keys, and error codes.
4. **Failure Modes & Mitigations:** Concrete mechanisms for retries, dead-letter queues, rate limits, and partial outages.
5. **Trade-offs & Alternatives Considered:** Why this design was chosen over at least 2 alternatives.
</output_format>
````

---

## Template 3: Research / Analysis Agent Prompt

Use for deep research, library/tool evaluation, literature synthesis, or market analysis.

````markdown
<context>
**Background.** `<2–4 sentences: the project, its stage, and the decision this research feeds.>`

**Current state.** `<One short paragraph on what is already known, tried, or assumed.>`

**The real problem.** `<One short paragraph naming the uncertainty or trade-off, not the list of candidates.>`

**Why now / what is at stake.** `<What decision is blocked, by when, and what a wrong choice costs.>`
</context>

<task>
Investigate `<topic/question>` and deliver an evidence-backed analysis so we can make `<exact decision to make>`.

- **Must evaluate:** `<specific tools, papers, or approaches>`
- **Explicitly excluded:** `<what to skip and why>`

Score each candidate against these weighted criteria:
1. `<Criterion 1 (Weight %): e.g., Production readiness, license, maintenance velocity>`
2. `<Criterion 2 (Weight %): e.g., Benchmark accuracy / latency under condition X>`
3. `<Criterion 3 (Weight %): e.g., Integration effort with our stack>`
</task>

<constraints>
- **Evidence standard:** Cite primary sources (official documentation, reproducible benchmarks, source code, or peer-reviewed papers from `<e.g., 2025–2026>`) with direct links. Flag unverified claims explicitly.
- **What makes this report fail (do NOT do):** `<e.g., Do not copy marketing fluff; do not give an "it depends" conclusion without a clear winner for our constraints>`
</constraints>

<output_format>
1. **Executive Verdict:** Direct, opinionated recommendation for our use case in 3–5 sentences.
2. **Comparison Matrix:** Markdown table scoring all candidates across the weighted criteria.
3. **Deep-Dive Analysis:** Concrete strengths, hidden gotchas, and failure modes per candidate.
4. **Open Risks:** What remains unverified and what would change the verdict.
</output_format>
````

---

## Template 4: Writing / Content / Spec Agent Prompt

Use for technical writing, documentation, product specs, or external communication.

````markdown
<context>
**Background.** `<2–4 sentences: the product, the target audience, and the situation this document addresses.>`

**Current state.** `<One short paragraph on what exists already and what is missing or misunderstood.>`

**The real problem.** `<One short paragraph naming the need, friction, or misconception the document must resolve.>`

**Why now / what is at stake.** `<What the reader loses by not acting.>`
</context>

<task>
Write `<document type>` about `<topic>` so that `<target reader>` can `<exact action or takeaway after reading>`.

**Core thesis:** `<The central argument or takeaway in 1–2 sentences.>`

It must cover (MECE):
1. `<Key argument/fact + concrete example to include>`
2. `<Key argument/fact + concrete example to include>`
3. `<Actionable next steps for the reader>`
</task>

<constraints>
- **Language & length:** Write in `<target language>`, `<word count range>`.
- **Voice & tone:** `<e.g., direct, authoritative, practical prose>`
- **Must avoid:** `<e.g., AI throat-clearing intros ("In today's fast-paced world..."); unsubstantiated claims without code/data examples; passive voice>`
- **Must hold:** It opens immediately with the core value proposition, and every claim or instruction is backed by a concrete example, table, or snippet.
</constraints>

<output_format>
Return the finished document only, in `<Markdown / plain text / other>`, with `<title / headings / TL;DR as needed>`.
</output_format>
````
