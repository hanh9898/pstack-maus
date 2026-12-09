# Department executive ketchup

Use this playbook when the operator asks for a fast Department-wide status catch-up or at a scheduled end-of-day/start-of-day review. You need `department-ketchup`, `department-scope`, `department-state-contract`, and `department-approval-packet`.

1. **Confirm read-only scope.** Verify with `department-scope` which rooms, state files, repositories, and automations you are authorized to inspect. Keep the entire run strictly read-only — no code edits, no restarts, no external sends.
2. **Verify directly at live sources.** Check active work-item state files, open PRs/MRs (`gh` / `glab`), teammate availability (`list_bots`), active/stalled threads (`list_threads`), and visible automations (`trigger_info`). Never copy numbers from older bot summaries; mark any inaccessible source explicitly.
3. **Lead with pending human decisions.** Collect every approval, choice, or unblock waiting on the user across all bots, ordered riskiest or most blocking first, formatted so the user can decide each item from this single reply (`department-approval-packet` / `department-ketchup`).
4. **Deliver a compact briefing.** Open with 2 decision lines (live verified snapshot + next action or `NO CHANGE`), followed by the pending calls, one plain spoken line per active workstream, and at most 3 lines for real incidents or resource leaks. Keep private material out of shared replies.
