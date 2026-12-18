---
name: clarify-and-prompt
description: Clarify the real problem behind a request by identifying its domain and underlying need through bounded questions (3-5 in round 1, at most 3 in round 2, max 2 rounds), asking first whether the workspace should be inspected, then generate a self-contained, idea-level task prompt (what and why, never the workspace's files, names, or schemas) the user gives to an AI agent as its starting instruction. Use when the user asks to clarify a problem, refine an idea into a prompt, or generate a detailed prompt for an agent. Do NOT use when the user wants immediate task execution or formal SDLC wiki documentation.
version: 1.4.0
license: MIT
---

# Clarify and Prompt

Turn rough ideas or underspecified requests into a complete, self-contained task prompt. The centre of gravity is the **real problem**: name the domain, find the need behind the requested solution, and only then shape a prompt. The user pastes the result into an agent as the agent's **first and only instruction**, so it must carry every intent and decision the agent cannot work out alone. It carries the **idea** (what is wanted, why, and the limits the user chose), not an inventory of the workspace: the agent finds the *where* and *how* by exploring.

> **This is not a handoff.** The receiving agent is not continuing another session and has no prior work to pick up. The prompt must read as a fresh task brief addressed directly to the agent ("Your task is..."), not as a summary of a past conversation, because an agent that believes earlier work exists will search for it or skip setup.

## Core Principles

- **Clarify the real problem, not the request:** Treat the first message as a symptom or a proposed solution. Establish the domain (coding, game, research, writing, operations...) and the underlying need behind it before writing anything.
- **Workspace inspection is opt-in:** Never read project files on your own initiative. Ask the user first whether they want you to scan the current workspace, because the problem often lives outside it. Scanning is only justified when the user says yes or already supplied the files.
- **Framework-driven inquiry:** Select the right problem-framing method via the Method Router below rather than asking random surface-level questions because structured frameworks expose root causes, hidden risks, and measurable criteria in fewer turns.
- **Bounded questioning:** Ask 3–5 high-leverage questions in round 1 and at most 3 in an optional round 2, because open-ended interviews cause decision fatigue. The context-scan question is separate and does not count toward this limit.
- **Stop early when clear:** Skip remaining rounds as soon as the real problem, constraints, and acceptance criteria are unambiguous, or when the user says "enough" / "create the prompt now".
- **Self-contained output:** Write the final prompt as a fresh task brief. The agent starts with zero knowledge of this clarification chat, so inline every intent and decision it needs and cannot discover by exploring.
- **Idea, not inventory:** The prompt conveys the idea precisely; it does not describe the workspace. What you read during a scan is for asking sharper questions and checking feasibility. It stays in the interview and never gets copied into the prompt (paths, module, class, table, or field names, stack and versions, current code behaviour). Apply the Altitude Filter in Phase 4 before printing.
- **Plain requirements:** State decisions as requirements ("Use HMAC-SHA256"), not as outcomes of a conversation, because phrases like "as discussed" imply a session the agent cannot see.
- **Task only, no role, no plan:** Do not assign a persona ("You are a Senior Engineer..."), because it adds no task information. Do not prescribe an execution plan or step list, because the prompt's job is to state the problem precisely and let the agent decide how to solve it.
- **Prose framing, not a code dump:** Write the prompt's `<context>` as a short brief in continuous paragraphs. Do not paste file trees, entry-point inventories, or code into it; point at the repo once and let the agent explore.
- **Match the user's language:** Conduct the interview and write the final prompt in the language the user used, unless they request a specific output language for the prompt.

## Workflow

```
Phase 1: Problem Framing & Method Routing (ask about workspace scan first)
       │
       ▼
Phase 2: Framework-Driven Clarification (3–5 questions in round 1, ≤3 in round 2)
       │
       ▼
Phase 3: Synthesis Summary (SCQA + Decisions + Pre-mortem Risks + Assumptions)
       │
       ▼
Phase 4: Prompt Generation (Fenced code block + optional file save)
```

### Phase 1: Problem Framing & Method Routing

1. **Name the domain and the real problem:** Classify the task domain (Coding/Bugfix, Architecture/System Design, Research/Analysis, Writing/Content, or a non-software domain) and state in one sentence what you believe the underlying problem is, separate from the solution the user proposed.
2. **Ask whether to inspect the workspace (mandatory, before any file read):** Ask a single explicit question such as: *"Should I scan the current project to ground this, or is the problem not tied to this workspace?"* Offer a recommended default based on the message. Then behave accordingly:
   - **User says scan:** inspect only the files needed (manifest, README, target module) to ground your questions and check feasibility. Treat the findings as interview material, not prompt content.
   - **User says no / problem is elsewhere:** do not read any project files; ask the user to paste or describe the relevant context instead.
   - **User already supplied files or explicitly asked for a scan:** treat consent as given.
3. **Route to the right clarification frameworks:** Diagnose where the user's request is weak and pick 1–2 primary methods plus the mandatory closing checks from `references/question-frameworks.md`:

| Symptom in User Request | Primary Framework to Apply | Purpose |
|---|---|---|
| Prescribes a solution without clear root problem ("Build X for me") | **First Principles & 5 Whys** | Uncover the root cause and strip away unnecessary assumptions |
| User/product feature with fuzzy value or trigger ("Add feature Y") | **Jobs-to-be-Done (JTBD)** | Lock down *When [situation] → I want [action] → So I can [outcome]* |
| Tangled, multi-part, or messy context | **SCQA + MECE** | Frame *Situation → Complication → Question* and split into non-overlapping branches |
| Uses vague adjectives ("fast, clean, modern, secure, thorough") | **Socratic Quantification** *(Mandatory)* | Convert subjective words into testable numbers, thresholds, or concrete rules |
| High risk of the agent hallucinating or over-engineering | **Pre-mortem / Inversion** *(Mandatory)* | Ask "What would make this output a failure?" to lock down **Non-Goals** and edge cases |

### Phase 2: Framework-Driven Clarification

Ask **3 to 5 numbered questions** in a single turn, synthesized from the chosen frameworks:

- **Question composition per round:**
  1. **1–2 Real-problem questions** (from *First Principles / 5 Whys / JTBD / SCQA*) to confirm what is actually broken or needed, who experiences it, and which domain the work belongs to. Ask these before any solution-detail question.
  2. **1–2 Socratic Quantification questions** (decompose via *MECE*) to pin down ambiguous technical trade-offs, inputs/outputs, or metrics.
  3. **1 Pre-mortem / Inversion question** to surface failure modes, boundaries, and strict Non-Goals.
- **Ground questions in the user's own words:** Quote the phrase that triggered the question so the user sees why it is worth their attention, and avoid questions that only make sense after reading the repo unless they agreed to a scan.
- **Propose a recommended default** for each question (e.g., `*(Recommended: Option A — reason)*`) because giving a concrete starting option lets the user reply quickly (`1A, 2B, 3 ok`) instead of typing essays.
- **Round 2 (only if needed):** Run a second round of at most 3 questions only if critical blockers remain after Round 1. If the user leaves some questions unanswered, turn the recommended defaults into explicit assumptions and move to Phase 3.

### Phase 3: Synthesis Summary

Before outputting the prompt, display a brief synthesis structured by **SCQA** and **Pre-mortem** so the user can verify alignment at a glance:

```markdown
### Agreed Summary
- **Situation & Real Problem (SCQA):** [Current state + the underlying need + why change is needed now]
- **Core Objective (JTBD):** [1-sentence exact outcome]
- **Key Decisions & Quantified Constraints (Socratic & MECE):** [Choices the user made and the measurable thresholds they set or accepted]
- **Guardrails & Non-Goals (Pre-mortem):** [What the agent must NOT do + failure modes avoided]
- **Left to the agent:** [Design details deliberately not specified: names, schemas, exact timings, file locations. Tell the user they can pull any of these back in]
- **Assumptions:** [Defaults applied for any skipped questions, kept out of the prompt unless they change what the agent must do]
```

### Phase 4: Prompt Generation

Select the matching domain blueprint from `references/prompt-templates.md` and generate the complete prompt inside a single fenced markdown code block (` ```markdown ... ``` `) so the user can copy-paste it directly.

Every generated prompt uses exactly four XML-tagged sections, in this order, and nothing else (no role line, no execution plan, no step list). The fourth section depends on the kind of task:

```
<context>      what is going on and why (the real problem)
<task>         the exact outcome required, plus the requirements
<constraints>  quantified limits, non-goals, failure modes to avoid
<output_format> OR <acceptance_criteria>   (pick one, see below)
```

**Choosing the fourth section:**
- **`<output_format>`** when the task must produce a report or document with a defined shape (research report, design spec, written content, analysis). Describe the template: sections, tables, layout, language.
- **`<acceptance_criteria>`** when the task is to complete a concrete action (implement a feature, fix a bug, refactor, migrate). List the checkable conditions that prove it is done, such as observable behaviours and the project's existing checks passing (stated generically, not as exact commands).
- Never include both. If a report task also has a few must-pass checks, fold them into `<constraints>`.

1. **`<context>`:** A readable brief in continuous paragraphs — the domain and background, the current state, the real problem (not just the requested feature), and why it matters now. No raw chat logs, no file trees, no code dumps, no file-by-file inventories. If the agent works in a repo, say so in one sentence and tell it to explore the codebase itself.
2. **`<task>`:** The exact outcome in 1–3 sentences, then the functional requirements (MECE-grouped), written as behaviour in the domain's own words. A name, number, or format appears only if the user decided it or the outcome breaks without it. State *what* must be true, never a numbered sequence of steps for *how* to get there, and never the schema or identifiers the agent should design itself.
3. **`<constraints>`:** Socratic measurable rules (numbers, limits, stack, language/tone), explicit Non-Goals, and Pre-mortem failure modes to prevent.
4. **`<output_format>` or `<acceptance_criteria>`:** For `<output_format>`, the exact shape of the report or document to return. For `<acceptance_criteria>`, a checklist of concrete, testable conditions the finished work must satisfy.

For `<context>`, follow this prose shape (adapt the language and paragraph count; do not turn it into a bullet inventory):

```markdown
<context>
**Background.** Two to four sentences: what the project is, who uses it, and how it works at a high level.

**Current state.** One short paragraph on what already exists and where it stops, in plain language.

**The real problem.** One short paragraph naming the underlying need or friction, not the requested implementation.

**Why now / what is at stake.** One short paragraph on the consequence of leaving it, plus the constraints the solution must respect.
</context>
```

Keep the whole `<context>` under roughly half a page. If a fact is only discoverable by reading the repo, leave it out. The single exception: the problem cannot be understood without it and the user confirmed it during the interview. Then state it in one plain sentence about behaviour ("the game has three playable tiers; the fourth is only a construction timer"), with no paths or identifiers.

#### Altitude Filter (run on the draft before printing)

For every detail in the draft ask: *did the user decide or say this, and could the agent fail to recover it by exploring?* If neither, delete it.

| Keep (idea) | Drop (workspace or design detail) |
|---|---|
| The outcome and the real problem, in domain words | File paths, directory layout, and module, class, function, table, column, endpoint, or config-key names found in a scan |
| Decisions the user made, as behaviour or limits ("signed with HMAC-SHA256", "retry up to 5 times") | Stack and version lists read from manifests (keep one only if the user made it a requirement) |
| Non-goals and failure modes the user named, in their words ("do not touch the payment service") | Schemas, field lists, header names, timings, and library picks the interviewer invented as assumptions |
| Quantified limits the user set or accepted | Existing behaviour told at code level ("`create_order` calls...") instead of what it does |
| Checks stated generically ("the project's existing tests pass") | Exact test or lint commands read from the repo |

- **The user's own vocabulary stays.** A name the user typed ("the payment service") remains as they wrote it.
- **No workspace, no discovery.** When the problem lives outside the repo or the user pasted the material, the agent cannot explore for it. Keep the facts it needs, at idea level.
- **When unsure, omit.** Add one line to `<constraints>`: "Where details are not specified here, choose what fits the existing codebase and its conventions." Phase 3's *Left to the agent* line lets the user restore anything that matters.

**Post-output action:** After printing the fenced prompt block, ask the user in one short line if they want to tweak any section or save the prompt to a file (e.g., `.temp/prompt.md` or a custom path).

## Anti-Patterns to Avoid

| Anti-Pattern | Why It Fails | What to Do Instead |
|---|---|---|
| Reading project files before asking | The problem may not live in this workspace, and the scan spends context the user did not authorise | Ask once whether to scan; inspect only after consent |
| Dumping raw framework jargon on the user ("Please state your MECE SCQA and JTBD") | Makes the interview feel like a business school exam | Apply the frameworks silently to craft sharp, natural questions with options |
| Asking 10+ questions at once | Overwhelms the user and stalls progress | Cap at 3–5 highest-leverage questions with recommended defaults |
| Accepting the requested solution as the problem ("Build X") | Produces a polished prompt for the wrong thing | Ask what breaks without X and which domain it belongs to before detailing X |
| Adding an execution plan or "suggested steps" to the prompt | Pre-decides the solution, constrains the agent, and goes stale when the agent finds a better path | Specify the outcome in `<task>`, limits in `<constraints>`, and the report shape (`<output_format>`) or done-checks (`<acceptance_criteria>`) in the last section |
| Filling `<context>` with file paths, code, or entry-point lists | Reads like a diff, not a brief, and rots as the repo changes | Write prose paragraphs; name the repo once and tell the agent to explore |
| Copying scan findings into the prompt (stack, module names, table or field names, current code flow) | Buries the idea under detail the agent can read itself, goes stale, and pins the agent to the interviewer's reading of the code | Use the scan to ask better questions; in the prompt state the idea and the user's decisions only (Altitude Filter) |
| Designing for the agent (column lists, header names, backoff timings, library picks nobody asked for) | Turns the interviewer's guesses into requirements the agent will obey literally | Leave design details to the agent; list them under *Left to the agent* in the summary |
| Referencing "as we discussed above" inside the generated prompt | The receiving agent has no access to this conversation | Inline all context, decisions, and constraints directly into the prompt |
| Framing the prompt as a handoff ("Continuing from a previous session...") | The agent assumes earlier work exists, looks for it, or skips setup | Write a fresh brief: `<context>`, `<task>`, `<constraints>`, and `<output_format>` or `<acceptance_criteria>` |
| Opening with a role ("You are a Senior Engineer...") | Adds no information and distracts from the task | Open with `<context>` and go straight to the problem |
| Leaving vague adjectives ("make it fast, clean, modern") | Agents interpret vague adjectives unpredictably | Use Socratic questioning to translate into testable constraints (e.g., "p95 < 200ms") |

## References & Examples

- `references/question-frameworks.md` — Deep-dive guide on the 5 problem-clarification frameworks (First Principles/5 Whys, JTBD, SCQA+MECE, Pre-mortem Inversion, Socratic Questioning) and domain question banks.
- `references/prompt-templates.md` — Ready-to-fill `<context>/<task>/<constraints>/<output_format | acceptance_criteria>` prompt blueprints for Coding, Architecture, Research, and Writing tasks.
- `assets/trigger-evals.json` — Positive and negative trigger cases plus output checks for validating this skill.
- `examples/sample-session.md` — End-to-end example showing how frameworks drive clarification, synthesis, and the final copy-pasteable idea-level prompt, including what it leaves out on purpose.
