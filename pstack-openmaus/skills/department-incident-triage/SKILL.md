---
name: department-incident-triage
description: "Classify and recover from stalled, failed, or unreachable teammate runs in a Department with strict retry caps, side-effect checks, and clean thread housekeeping."
---

# Department incident triage

Give a Department Chief a disciplined recovery path when a teammate fails, stalls, or cannot start (such as alerts arriving in `"Problems to look at"`). Pair with `department-handoff` and `department-shared-resources`.

## Classify before acting

Inspect the failure report, the target thread/state file, and real destination side effects first — never retry blindly. Route to exactly one branch:

1. **Transient runtime failure or stall** (network blip, model timeout, interrupted turn, no corrupted writes):
   - Confirm the prior run is no longer writing and check whether partial side effects already landed.
   - Resume with `retry_thread` at most **twice** on the same thread. Never retry a third time.
2. **Bad brief, wrong scope, or rejected handoff** (missing target ID, ambiguous deliverable, permission mismatch):
   - Do not use `retry_thread`; fix the brief itself and reassign once via `coordinate_bots` (after verifying recipient via `list_bots`).
3. **Local resource contention** (port collision, leaked container, exhausted RAM, locked worktree):
   - Inspect and clean only the stalled run's leaked resources per `department-shared-resources` before retrying once.
4. **Human-only blocker** (sign-in required, missing credential, unanswered product decision, host permission/setting):
   - Zero retries. Report plainly in 1–2 sentences what failed, why only the user can unblock it, and stop.

## Post-recovery hygiene

- Close idle bot-opened threads (`close_thread`) once work is finished or superseded; never close threads started by the user.
- Update the work item's state file (`department-state-contract`) with the current owner and status.
- If the same failure mode occurs a second time, log it for `department-correct` so the root cause is fixed structurally.
