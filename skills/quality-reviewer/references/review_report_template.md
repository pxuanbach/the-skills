# Quality Review Report Template

Use this layout for the report, whether it is shown in the conversation or saved to a file (default `.quality-review/quality-review.md`). The frontmatter is required only when saving; the validator checks it.

```markdown
---
title: Quality Review Report for <Target>
scope: <what was reviewed, e.g. "uncommitted changes", "branch feat/login vs main", "src/auth/">
status: APPROVED # Options: APPROVED | CHANGES_REQUESTED
---

# Quality Review Report: <Target>

## Review Summary
- **Overall Status**: APPROVED / CHANGES_REQUESTED
- **Scope**: <same as frontmatter `scope`>
- **Intent assumed**: <user/PR-stated intent, or the inferred one>
- **Tests**: <command and result, or "not run">
- **Evaluated Files**:
  - `path/to/file1.py`
  - `path/to/file2.py`
- **Skipped**: <generated/vendored/data files, or "none">

## 12-Point Checklist Evaluation

| # | Checklist Criteria | Assessment | Notes |
|---|-------------------|------------|-------|
| 1 | Design & Integration Points | PASSED | Clean architecture, data contracts & API chaining verified |
| 2 | Functionality & Routing Logic | PASSED | Fulfills intent, route guards & navigation handled |
| 3 | Error Handling & Resilience | PASSED | Graceful failure paths, no silent unhandled errors |
| 4 | Edge Cases & Data Boundaries | PASSED | Checked boundaries, concurrency & race conditions |
| 5 | Complexity & Over-engineering | PASSED | Simple, maintainable implementation |
| 6 | Test Coverage & Flow Verification | PASSED | Unit & integration/workflow tests pass |
| 7 | Naming Conventions | PASSED | Clear and descriptive identifiers |
| 8 | English Comments & Clarity | PASSED | Clear comments explaining 'WHY' |
| 9 | Style Guide Adherence | PASSED | Follows language & project style |
| 10 | Codebase Consistency | PASSED | Consistent with existing conventions |
| 11 | Documentation Updates | N/A | No public API or setup changes |
| 12 | Every Line & System Context | PASSED | Full line-by-line review & system health |

Assessment values: `PASSED`, `FAILED`, `N/A` (criterion does not apply to this change).

## Detailed Findings & Action Items

### Required Changes (if status = CHANGES_REQUESTED)
1. **`path/to/file.py:42`**: Issue description. Fix: concrete change to make.
2. **`path/to/other.ts:17`**: Issue description. Fix: concrete change to make.

### Suggested Improvements
- **`path/to/file.py:88`**: Optional improvement and why.

### Strengths & Commendations
- Highlights of exceptionally clean code or design choices.
```
