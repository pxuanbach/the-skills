---
name: security-reviewer
version: 2.0.0
license: MIT
description: |
  Invoked via `/security-reviewer`. Standalone security review of a diff, branch, or codebase: runs built-in Python scanners (FastAPI, Next.js, secrets), triages their findings, audits the remaining risk across 10 vulnerability categories (injection, auth, data exposure, crypto, etc.), and issues a PASS/FAIL decision with exploit-backed findings. Needs no wiki, plan, or other skill. Does not fix vulnerabilities, write code, or evaluate code style — only audits and reports security findings.
---

# Security Reviewer Skill

Audit source code and dependencies for vulnerabilities across 10 security categories, filter false positives, and report a PASS/FAIL decision. The input is code, nothing else: no wiki, no plan file, no prior pipeline step.

Working files and the report go to `.security-review/` in the project root (`scan-plan.json`, `findings.json`, `security-review.md`). Suggest adding it to `.gitignore`; do not commit it unless the user asks.

## Workflow

```
1. Resolve Scope + Automated Scan (plan_scan.py → run_scan.py → findings.json)
               ↓
2. Triage findings + 10-Category manual audit + independent verification
               ↓
3. Filter Low-Impact Items (references/false_positive_rules.md)
               ↓
4. Report Decision (PASS / FAIL)
               ↓
5. Save & Validate (validate_security_review.py)
```

---

### Step 1: Resolve Scope + Automated Scan
Code runs first, reading second: the scripts find stacks, attack surface and rule matches deterministically, and your reading in Step 2 is scoped by their output.

1. **Resolve scope.** Pick the first rule that applies:
   - **User named a target** (paths, directory, branch, commit range): use exactly that. Paths → `--files`; a base ref → `--diff <base-ref>`.
   - **Uncommitted changes exist**: `--diff HEAD` (staged, unstaged, and untracked files).
   - **Clean tree on a feature branch**: `--diff $(git merge-base HEAD <default-branch>)`.
   - **Default branch, clean tree, no target**: full scan (omit `--diff`/`--files`) and say so.
2. Build the scan plan:
   ```bash
   python <SKILLS_DIR>/security-reviewer/scripts/plan_scan.py <project-dir> --diff <base-ref> --out <project-dir>/.security-review/scan-plan.json
   ```
3. Read the summary it prints. The plan is the source of truth for scope, not your own file search:
   - **Projects**: detected stacks (`nextjs`, `fastapi`, `generic`) and their roots. Profiles and per-repo overrides are described in `references/scan_profiles.md`.
   - **Hotspots**: attack-surface locations (route handlers, Server Actions, FastAPI endpoints, raw SQL, CORS, ...). Every hotspot must be reviewed in Step 2.
   - **Coverage**: per category, `planned` (a built-in scanner covers it), `degraded` (scanner unavailable — review manually), or `manual`.
   - **Unprofiled files**: changed files no framework profile covers — review them manually.
4. Run the built-in scanners (stdlib Python, no installs). Add `--no-deps` to skip the optional `npm audit` / `pip-audit` registry lookup:
   ```bash
   python <SKILLS_DIR>/security-reviewer/scripts/run_scan.py <project-dir>/.security-review/scan-plan.json
   ```
   This writes `.security-review/findings.json`. Rules per scanner are listed in `references/scan_rules.md`. Every finding starts as `untriaged`.
5. If Python is unavailable or a scanner fails, say so in the report, mark the affected categories `degraded`, and cover them with the manual audit.

---

### Step 2: Triage & 10-Category Vulnerability Analysis
**2a. Triage automated findings.** For each finding in `findings.json`, open the code at `file:line` and decide:
- `confirmed` — the input is attacker-reachable and the impact is real. Fill the four claim fields (**Attacker**, **Entry Point**, **Boundary**, **Impact**) from `references/verification.md`; if Attacker or Impact cannot be made concrete, reject instead.
- `rejected` — with a one-line reason (e.g. "auth enforced by middleware matcher `/api/:path*`", "value is a constant").
- `needs_validation` — the deciding fact is outside the source (deployment config, proxy, IdP).

Record every high/medium finding in the report's `## Automated Scan Triage` table; the validator fails on any that are missing.

**2b. Manual audit.** Scan code for issues in `references/vulnerability_catalog.md`. Scope comes from `scan-plan.json`: review every hotspot, and read code yourself for each category whose coverage status is `degraded` or `manual`, or whose owner is `tool+manual` (authorization, IDOR and business logic cannot be decided by pattern matching).

1. **Injection Attacks**: SQLi, Command Injection, LDAP, XPath, NoSQL, XXE.
2. **Authentication & Authorization**: Broken auth, privilege escalation, IDOR, session flaws.
3. **Data Exposure**: Hardcoded keys/tokens, secret logging, unencrypted transmission.
4. **Cryptographic Issues**: Weak hashing (MD5, SHA1), static keys, predictable random numbers.
5. **Input Validation**: Missing boundaries, unsafe string formatting, buffer overflows.
6. **Business Logic Flaws**: Race conditions, TOCTOU flaws, state manipulation.
7. **Configuration Security**: Insecure defaults, missing security headers, open CORS (`*`).
8. **Supply Chain**: Outdated packages, typosquatting risks.
9. **Remote Code Execution**: Unsafe deserialization (`pickle`, Java), `eval()`, `exec()`.
10. **Cross-Site Scripting (XSS)**: Reflected, stored, or DOM-based XSS.

**Parallel subagents for large scopes** (only when the platform supports delegation):
- Split scan scope across 2 subagents when inspecting extensive codebases:
  - Subagent A: injection, auth, data exposure, cryptography.
  - Subagent B: input validation, business logic, configuration, supply chain, RCE, XSS.
- Each subagent returns: `category`, `file`, `line`, `severity`, `attacker`, `entry_point`, `boundary`, `impact`.
- Merge findings and filter false positives in the main agent.

**2c. Independent verification.** Every high/medium finding you want to mark `confirmed` (from 2a or 2b) goes to a fresh verifier sub-agent whose only job is to disprove it. A different agent from the one that found it confirms it, which removes confirmation bias. Use the prompt and verdict mapping in `references/verification.md`: `upheld` → `confirmed`, `disproved` → `rejected`, `unresolved` → `needs_validation`. Only `upheld` findings can make the status `FAIL`. If the platform cannot delegate, say so in the report and leave those findings as `needs_validation`.

---

### Step 3: False Positive & Impact Filtering
Apply rules from `references/false_positive_rules.md`:

- Ignore DoS or CPU exhaustion without execution impact.
- Ignore generic rate-limiting recommendations.
- Ignore theoretical validation issues without exploit paths.
- Ignore open redirects unless chained to token theft.

Report only vulnerabilities with concrete exploit paths.

---

### Step 4: Report Decision
Use `references/security_report_template.md`.

- `PASS`: Zero high/medium true-positive vulnerabilities.
- `FAIL`: At least one `upheld` high/medium vulnerability exists.

Present the report in the conversation, lead with the decision and the actionable findings, and end with the next action for the author. This skill audits and reports; it does not patch the code. A re-review is a new run after the author has fixed the findings.

---

### Step 5: Save & Validate
Save the report as `.security-review/security-review.md` (or the user's path). The validator reads `findings.json` from the same directory to check that every high/medium finding was triaged, so keep the report beside it.

```bash
python <SKILLS_DIR>/security-reviewer/scripts/validate_security_review.py <project-dir>/.security-review/security-review.md
```

Fix any validator error before reporting the review as done.
