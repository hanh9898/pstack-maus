---
name: department-correct
description: "Apply upstream correct to OpenMausBot-specific failures in Department reach, shared ownership, handoffs, or routines."
---

# Department correct

For repository failures, use upstream `correct`. This skill adds the checks for failures that arise from Department roles, scope, shared destinations, or duplicate wakes. Use `department-scope` to find the authoritative owner and the permitted control surface. For a handoff failure, reconcile the original receipt; for a routine failure, check competing owners or triggers with `department-routine-gate`.

Propose the exact change on the target the owner controls. If approval or the record version changed, stop and obtain current approval for a fresh diff. In disposable scope, replay the original handoff, boundary crossing, or wake, then the equivalent permitted case. Verify that a second bot or routine cannot repeat the side effect and that legitimate work still succeeds. Record the owner, evidence, and any gap in host enforcement.
