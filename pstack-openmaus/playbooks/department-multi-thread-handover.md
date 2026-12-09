# Department multi-thread handover

Use this playbook when a coordinator's side thread or scheduled wake handles a slice of work and must hand control back cleanly to the Chief's main conversation without losing state or duplicating assignments. You need `department-state-contract`, `department-handoff`, `department-scope`, and `poteto-mode` (`playbooks/session-pickup.md`).

1. **Claim lock before acting.** Read the work item's structured state file (`department-state-contract`). Verify no other active thread or worker already holds the item (`active_thread` / `owner_bot`). If another run is actively executing it, stop without duplicating work.
2. **Complete verifiable units.** Execute only the slice assigned to this thread, keeping bulk logs and evidence in workspace files rather than bloated chat prose. Update the state file after each verifiable milestone.
3. **Prepare handover state.** Before ending the turn, write the final verified stage, pinned artifact/commit version, open blockers (if any), and concrete `next_action` into the work item's state file, and set `handover_to_main: true`. Keep the Department's overview table at 1–2 current lines for this item.
4. **Send one silent receipt and tidy up.** Post a single compact receipt (3–5 lines: item, verified outcome from real source, artifact/version pointer, next action) with an ASCII deduplication key to the Chief's main conversation in non-waking mode. Close any finished bot-opened helper threads (`close_thread`) while leaving user-started threads untouched.
