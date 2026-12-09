---
name: department-state-contract
description: "Keep multi-bot, multi-thread Department state compact and conflict-free: one structured state file per active work item, a thin overview table, silent handover receipts to the Chief's main thread, and source-of-truth verification."
---

# Department state contract

Prevent context bloat, stale summaries, and split-brain writes when multiple bots or parallel threads operate on the same Department's work. Pair with `department-handoff` and `principle-guard-the-context-window`.

## Rules

1. **One structured state file per active work item.** Store live execution state in one machine-readable file per item (e.g., `<work-dir>/<item-id>/status.json`) holding: `item_id`, `stage`, `owner_bot`, `active_thread`, `artifact_ref`, `pinned_version`, `handover_to_main`, `updated_at`, and `next_action`. Update it before ending any turn that changes state.
2. **Thin overview, separate history.** Keep the Department's overview table to at most 1–2 current lines per active item (status, owner, blocker, next step). Move long timelines, logs, and past runs into per-item history files so coordinators do not reload stale prose on every turn.
3. **Single active writer per item.** Before mutating a work item, check `active_thread` and `owner_bot` in its state file. Never let a scheduled wake or side thread overwrite an active worker's state or duplicate an in-flight assignment.
4. **Silent handover back to main.** When a coordinator's side thread finishes its slice and returns control to the Chief's main conversation:
   - Update the item's state file and set `handover_to_main: true`.
   - Post one compact receipt (3–5 lines: item, real outcome, pinned version/path, next action) with an ASCII deduplication key in non-waking mode to the main thread.
5. **Verify at the source of truth.** Before reporting status or numbers to the human, read the live source directly (git head, CI, container list, file on disk, state file) rather than copying counts or claims from another bot's prose summary.
6. **Only add metrics with a consumer.** Do not invent new log files or status fields unless a script, gate, or human decision reads and acts on them.
