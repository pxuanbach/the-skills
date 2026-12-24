# the-skills

A small repo of AI agent skills — modular, each skill is self-contained with its own `SKILL.md` and `references/`.

**License:** MIT
**Repo:** `https://github.com/pxuanbach/the-skills`

---

## Skills


| Skill                                          | Description                                                                                                                                                                                                                                                      |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [init-agents](skills/init-agents/)             | Analyzes repository structure, configurations, and conventions to generate a comprehensive `AGENTS.md` guide for AI agent collaboration.                                                                                                                        |
| [read-paper](skills/read-paper/)               | Read and analyze a single research paper using the 4-pass reading strategy and PACES framework. Cross-references with `MEMORY.md` and saves structured Markdown to `docs/paper_summary/`.                                                                       |
| [write-paper](skills/write-paper/)             | Plan, draft, revise, and polish a scientific paper with a story-first method (Goal → Problem → Solution, the nugget), section guides, line-level style lint, a mock reviewer pass, and a LaTeX/submission checklist. Never invents results or citations. |
| [research-workflow](skills/research-workflow/) | Structured 4-phase research workflow (problem framing → info gathering → analysis → report drafting) with parallel data collection, citation-grounded outputs, and reusable reference data for software comparisons, paper deep-dives, and PDF batch extraction. |
| [screenshot](skills/screenshot/)               | Capture screenshots of web pages with stealth mode to bypass anti-bot detection. Saves images to `.temp/` in the current workspace. Supports Cloudflare-protected sites.                                                                                         |
| [review-skill](skills/review-skill/)           | Review and validate Agent Skills for structural consistency, metadata accuracy, instruction clarity, and adherence to repo conventions.                                                                                                                |
| [clarify-and-prompt](skills/clarify-and-prompt/) | Clarify the real problem behind a request: identify its domain and underlying need, ask whether the workspace should be scanned, use structured frameworks (First Principles, 5 Whys, JTBD, SCQA/MECE, Pre-mortem, Socratic) via bounded questions (3–5/round), then generate a self-contained, idea-level task prompt (`<context>` / `<task>` / `<constraints>` / `<output_format>` or `<acceptance_criteria>`; states what and why, not workspace files or names; no role, no execution plan). |
| [re-present](skills/re-present/) | Re-present any long or dense text (article, report, paper, documentation, meeting notes, AI output) as a self-contained interactive HTML page with four reading depths (gist, insights, grouped details, verbatim source), fact vs AI-interpretation markings, claim-to-source links, motion diagrams that show the input and output of every step, formulas drawn as math, animated step-by-step diagrams for processes, data flows, sequences, state machines, feedback loops, bottlenecks (gauges that fill step by step), and before/after states, chosen from a visual grammar of patterns, hover explanations for every term and abbreviation (from the page glossary plus a shared glossary file), and charts only where they help. A mandatory claim audit checks each claim against the passage it cites, and a build script checks refs, flags numbers not found in the source, and refuses to build without the audit record. The agent asks which languages to offer; the page carries each as a translation of the audited first language and a language switch changes the page in place (English, Vietnamese, and Japanese labels built in). The page is set like a quarterly's interior: four cream leaves, one per reading depth, on a deep blue ground, in one embedded serif face, with a light and a dark theme and a print layout. |
| [quality-reviewer](skills/quality-reviewer/) | Standalone code-quality review of a diff, branch, or files against a 12-point checklist; returns APPROVED / CHANGES_REQUESTED with `file:line` findings. No wiki required. |
| [security-reviewer](skills/security-reviewer/) | Standalone security review: built-in Python scanners (FastAPI, Next.js, secrets), triage, 10-category audit, independent verification; returns PASS / FAIL. No wiki required. |


### New SDLC Workflow - RAD (4 skills)

A modular software development lifecycle workflow — each skill is self-contained and can be used independently or as a pipeline.


| Skill                                                | Role                                                                                                                                                             |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [requirement-analyzer](skills/requirement-analyzer/) | Gathers, clarifies, and formalizes software requirements and user stories into the LLM Wiki.                                                                     |
| [user-designer](skills/user-designer/)               | Transforms approved requirements into technical design, UI/UX mockups and implementation plans (`plan.md`).                                                      |
| [wiki-manager](skills/wiki-manager/)                 | Central documentation hub — manages, organizes, and queries all SDLC artifacts (requirements, designs, mockups, plans, evidence). Used by all other SDLC skills. |
| [constructor](skills/constructor/)                   | Executes implementation plans step-by-step — writes code, runs tests, and produces testing evidence in the LLM Wiki.                                             |


---

## Repo convention

Each skill lives under `skills/<skill-name>/`:

```
skills/
└── <skill-name>/
    ├── SKILL.md          # Required: YAML frontmatter + workflow body
    ├── references/       # Optional: pre-researched data and reusable patterns
    │   └── *.md
    └── examples/         # Optional: example outputs
        └── *.md
```

When adding a new skill:

1. Create `skills/<skill-name>/SKILL.md` with valid YAML frontmatter (`name`, `description`, `version`, `license`).
2. Add `references/` for context that the agent should load on demand.
3. Add a row to the table above (or to the SDLC Workflow table if part of that group).
4. Bump `CHANGELOG.md` under a new version section.

> **SDLC Workflow skills** are designed to work together as a pipeline: `requirement-analyzer` → `user-designer` → `constructor`, all coordinated through `wiki-manager`. `quality-reviewer` and `security-reviewer` are standalone: they review code directly and can be run after `constructor` or on any codebase, without the wiki. When adding a skill to this group, ensure frontmatter `name` and `description` are precise — agents use these fields to select the right skill automatically.

---

## Installation

Run a single command to launch an interactive selection menu. You can selectively choose which **Coding Agents** and which **Skills** to download and install (no git clone required):

### Windows (PowerShell)

```powershell
irm https://raw.githubusercontent.com/pxuanbach/the-skills/main/install.ps1 | iex
```

*Non-interactive / CLI flags (optional):*
```powershell
# Install specific skills to specific agents
.\install.ps1 -Targets claude,antigravity -Skills wiki-manager,constructor

# Install all skills to all agents
.\install.ps1 -Targets all -Skills all
```

### macOS / Linux (Bash)

```bash
curl -fsSL https://raw.githubusercontent.com/pxuanbach/the-skills/main/install.sh | bash
```

*Non-interactive / CLI flags (optional):*
```bash
# Install specific skills to specific agents
./install.sh --targets claude,antigravity --skills wiki-manager,constructor

# Install all skills to all agents
./install.sh --targets all --skills all
```

---

### Target Agent Directories

| Agent | Default Path |
|---|---|
| **Pi Agent** | `~/.pi/agent/skills` |
| **Claude Code** | `~/.claude/skills` |
| **Antigravity / Gemini CLI** | `~/.gemini/config/skills` |
| **OpenAI Codex CLI** | `~/.codex/skills` |
| **OpenCode** | `~/.config/opencode/skills` |

---

## License

MIT — see `LICENSE`.