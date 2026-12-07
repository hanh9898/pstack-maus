---
name: department-correct
description: "Remove a recurring Department failure at the lowest effective layer and verify both the failing and valid paths."
---

# Department correct

Start from a specific approved failure class. Reproduce the old failure with permitted fixtures. Prefer a change that prevents the failure (scope, routing, one owner or a destination constraint); use a skill instruction when enforcement is not possible there. Hand repository constraints to the repository owner; do not bypass team policy.

Show the targeted diff, blast radius, expected outcome and undo before any write. Apply only with authority for the selected surface. Replay the earlier failure and a valid case: the first must be blocked or routed correctly, the second must still succeed. Report owner, evidence, remaining gaps and reversibility. If the same record changed after review, stop and request a fresh diff rather than overwriting it.
