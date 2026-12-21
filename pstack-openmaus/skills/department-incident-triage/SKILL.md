---
name: department-incident-triage
description: "Classify a stalled, failed, or unreachable teammate run into one of two evidence-backed branches: retry a transient failure at most twice, or fix the brief or report to the user and stop."
---

# Department incident triage

Give a Department Chief a disciplined recovery path when a teammate fails, stalls, or cannot start (such as alerts arriving in `"Problems to look at"`). Pair with `department-handoff` and `department-shared-resources`.

## Cite, then classify

Every classification claim cites its proof (a link to or exact quote from the failure report, thread message, state file entry, or destination side effect) or is cut. Without proof of a transient cause, take branch 2. The state file's trail never replaces current proof; it only shows which fix last resolved this failure signature.

1. **Transient failure** (network blip, model timeout, interrupted turn, or a port, container, or worktree leaked by this run; no corrupted writes):
   - Confirm the prior run stopped writing and which side effects landed; clean only this run's leaked resources per `department-shared-resources`.
   - Resume with `retry_thread` at most **twice** on the same thread. Never retry a third time.
2. **Everything else** (bad brief, wrong scope, rejected handoff, sign-in, credential, product decision, host permission):
   - Zero retries. If the brief is at fault, fix it and reassign once via `coordinate_bots` (recipient verified via `list_bots`); otherwise tell the user in 1–2 sentences what failed, its proof or that the cause is unproven, and what they can do to unblock it, then stop.

## Post-recovery hygiene

- Close idle bot-opened threads (`close_thread`) once work is finished or superseded; never close threads started by the user.
- Update the work item's state file (`department-state-contract`) with the owner, status, and trail entry: failure signature, branch, proof link, outcome. A branch that resolves a signature is tried first next time; trail entries unused for 30 days are dropped; a signature that fails twice goes to `department-correct`.
