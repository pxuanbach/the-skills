---
name: quality-reviewer
version: 2.0.0
license: MIT
description: |
  Invoked via `/quality-reviewer`. Standalone code-quality review of a diff, branch, PR, or set of files against a 12-point checklist: design integrity, error handling, edge cases, complexity, naming, comments, style, test coverage, and documentation. Returns APPROVED or CHANGES_REQUESTED with file:line findings and concrete fixes. Needs no wiki, plan, or other skill. Does not review security vulnerabilities, write code, or fix issues — only evaluates the quality of the code it is pointed at.
---

# Quality Reviewer Skill

Review source code against the 12-point quality checklist and report a verdict with actionable findings. The input is code, nothing else: no wiki, no plan file, no prior pipeline step.

## Workflow

```
1. Resolve Scope (what code is under review)
          ↓
2. Gather Context (conventions, tests, intent)
          ↓
3. 12-Point Inspection (references/quality_checklist.md)
          ↓
4. Report Verdict (APPROVED / CHANGES_REQUESTED)
          ↓
5. Save & Validate (only when the user wants a file)
```

---

### Step 1: Resolve Scope
Pick the first rule that applies:

1. **User named a target**: files, a directory, a PR number, a branch, or a commit range. Use exactly that.
2. **Uncommitted changes exist**: review staged + unstaged changes plus untracked source files.
3. **Clean tree on a feature branch**: review `git diff $(git merge-base HEAD <default-branch>)..HEAD`.
4. **Nothing to diff** (default branch, clean tree, no target): ask the user what to review. Do not review the whole repository by default.

Then:
- List every file in scope. Skip generated code, lockfiles, vendored code, and data files, and say which you skipped.
- Read each file in full, not only the diff hunks. A change is judged in the context of its file and callers.

---

### Step 2: Gather Context
Collect only what the review needs, from the codebase itself:

- **Conventions**: `AGENTS.md`, `CLAUDE.md`, `CONTRIBUTING`, README, linter/formatter config, and neighboring files. These define "style" and "consistency" for this project.
- **Intent**: the user's description, PR description, or commit messages. If none exists, infer intent from the code and state the assumption in the report. Do not block on it.
- **Tests**: find tests that cover the changed code. If the project documents a test command and it is quick, run it and cite the result; otherwise record "tests not run" in the report. Never claim tests pass without having seen the output.

---

### Step 3: 12-Point Quality Inspection
Evaluate the code in scope against `references/quality_checklist.md`:

1. **Design & Integration Points**: Clean interfaces, schema validation, and multi-step API chains.
2. **Functionality & Routing Logic**: Route transitions, redirect codes, and route guards.
3. **Error Handling**: Failure fallbacks, error responses, and no silent try/catch blocks.
4. **Edge Cases & Data Boundaries**: Null/empty boundaries, concurrency, and token lifecycles.
5. **Complexity**: No speculative features or over-engineering. Solves the stated problem.
6. **Tests**: Unit and integration coverage for primary paths and failure states.
7. **Naming**: Clear, concise variable, function, and module names.
8. **Comments**: English comments explaining why a choice was made, not what the syntax does.
9. **Style**: Adheres to language and project conventions.
10. **Consistency**: Matches patterns in the existing codebase.
11. **Documentation**: Updates to READMEs, API contracts, or schemas when affected.
12. **Line-by-line Context**: Inspect every line of changed code in system context.

Rules for findings:
- Each finding cites `file:line`, states the problem in one sentence, and gives a concrete fix.
- Classify each finding as **Required** (a correctness, resilience, or maintainability defect that must change) or **Suggested** (an improvement the author may decline).
- Report only what you verified in the code. A criterion that does not apply to this change is `N/A`, not `PASSED`.
- Security vulnerabilities are out of scope; if you notice one, add a single line pointing to `/security-reviewer` and move on.

---

### Step 4: Report Verdict
Use `references/review_report_template.md`.

- `APPROVED`: no Required findings. Suggested findings may still be listed.
- `CHANGES_REQUESTED`: at least one Required finding.

Present the report in the conversation, lead with the verdict and the Required findings, and end with the next action for the author. This skill reviews and reports; it does not edit the code. A re-review is a new run after the author has made changes.

---

### Step 5: Save & Validate (optional)
Only when the user asks for a file. Default path: `.quality-review/quality-review.md` in the project root; use the user's path if given.

```bash
python <SKILLS_DIR>/quality-reviewer/scripts/validate_quality_review.py <path-to-quality-review.md>
```

Fix any validator error before reporting the file as done.
