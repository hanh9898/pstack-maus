# Department incident recovery

Use this playbook when a Chief receives a teammate failure or stall alert (such as in `"Problems to look at"`) or detects a stuck work item. You need `department-incident-triage`, `department-handoff`, `department-shared-resources`, and `department-state-contract`.

1. **Inspect live reality first.** Read the incident report, the work item's state file, and the destination artifact (git branch, PR/MR, output folder, running containers) to see whether partial writes already landed and whether the prior run is completely stopped.
2. **Classify and act on one route.** Apply `department-incident-triage`:
   - Transient stall with safe state → `retry_thread` (hard cap: max 2 retries on the same thread).
   - Bad brief, wrong recipient, or scope defect → fix the brief and reassign once via `coordinate_bots` (never blind retry).
   - Host resource collision (port/container/RAM/worktree) → clean only this run's leaked resources per `department-shared-resources`, then retry once.
   - Human-only blocker (sign-in, credential, approval, host permission) → 0 retries; report plainly in 1–2 sentences and stop.
3. **Update state and housekeep.** Record the recovery action and current owner in the item's state file (`department-state-contract`). Close superseded idle bot-opened threads (`close_thread`); never close user-started threads.
4. **Promote recurring causes.** If the same failure class occurs a second time, log the evidence for `department-correct` so the root cause is fixed with a structural guard rather than repeated manual retries.
