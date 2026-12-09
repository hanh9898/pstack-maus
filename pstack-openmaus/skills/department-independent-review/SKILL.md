---
name: department-independent-review
description: "Enforce author-vs-verifier separation across Department bots: pin exact artifact version or commit SHA, run read-only independent review, cap rework loops, and return structured verdicts to the coordinator."
---

# Department independent review

Separate authoring from verification across distinct Department bots so a bot never self-certifies its own deliverable. Pair with `department-scope` and `department-handoff`.

## Contract

1. **Self-check first, never self-verdict.** The authoring bot runs its own tests, checks, and evidence capture first, then reports the artifact pointer and exact version (`commit SHA`, draft revision, or file hash) to the coordinator. Self-checks are prerequisites, not independent verdicts.
2. **Pin the reviewed version.** The coordinator opens a separate read-only review handoff (`coordinate_bots` with `thread: "new"`) to an eligible reviewer bot that did not author the change. The brief names: goal/acceptance criteria, exact artifact path, pinned commit SHA or revision hash, and the author's evidence pointers.
3. **Strict read-only scope.** The reviewer inspects and runs read-only probes or isolated checks without editing the author's branch, draft, or shared files. If a finding requires executing a repro, keep scratch files outside the author's working tree.
4. **Structured verdict.** The reviewer returns exactly one verdict to the coordinator:
   - `PASS` — every acceptance criterion verified on the pinned version with cited evidence.
   - `FAIL` — concrete, reproducible defects with exact location, command/observation, and expected behavior.
   - `BLOCKED` — missing access, broken environment, or ambiguous requirement preventing verification.
5. **Rework cap and fresh re-verification.** The coordinator checks that the verdict matches the latest pinned version before advancing any gate. On `FAIL`, send focused rework (`rework: true`) to the authoring bot, then re-verify the new version. Cap rework at 2 rounds per gate; if still failing or non-convergent, escalate to the human with what failed and why.
6. **No independent reviewer available.** Never fake separation with a consultation or self-review; report the gap explicitly as unverified.
