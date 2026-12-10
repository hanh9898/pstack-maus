---
name: no-comments
description: "Audit a code diff for useless comments and workaround code using Comment Sicko rules, fix accepted findings in scope, and offer structural encodings for claimed constraints."
---

# No comments (OpenMausBot)

Review the diff in a separate pass. Remove useless comments and workarounds. Where possible, express real constraints in code rather than comments.

## Scope

Use the caller's files or diff. Otherwise diff the current branch against the repository's default base branch (including uncommitted working-tree changes).

## Steps

1. **Run the Comment Sicko pass.** Read `references/comment-sicko.md` verbatim. Audit every changed file and hunk in scope without defending your earlier edits. Keep edits strictly within scope. If the diff is very large, you may delegate the read-only pass to a read-only reviewer teammate or a separate thread through `openmausbot-harness`, if available. Give the reviewer `references/comment-sicko.md` verbatim.
2. **Triage every finding:**
   - Reject application-code edits outside scope, exception-protected deletions, or misstated `MUST KILL` reasons.
   - Keep a comment only with concrete proof that it explains an external constraint we cannot change.
   - Audit missed lint and type suppressions: correctness or safety suppressions remain actionable `MUST KILL`s.
   - Before accepting thin `IMPORTANT` or `do not remove` claims, trace the symbol via git history (`git log -S` / `git blame`) or `why`. Delete refuted or ambiguous comments; leave `REVIEW` keeps about external rules open in your report.
3. **Shape non-trivial fixes:** Fix trivial accepted flags directly (delete dead paths, drop unused parameters, call the real API). If a workaround removal needs a structural shape change, run `architect` first, then implement.
4. **Fix the root cause in scope:** Remove every named workaround with the smallest root-cause fix inside scope (guided by `principle-fix-root-causes` and `principle-redesign-from-first-principles` without widening scope). Report out-of-scope root causes open. Never bolt on symptom guards.
5. **Constraint comments:** For comments claiming invariants (`do not remove`, `do not change wording`, `talk to X before changing`), keep notes about external things we cannot change. Otherwise offer or apply the cheapest in-scope type, runtime assertion, test, or lint encoding, then delete the comment; follow the active department's approval rules before applying out-of-scope encodings.
6. **Report:** Include deletion count, restored comments, `REVIEW` keeps, workaround fixes, encodings added/proposed, and any open out-of-scope items.
