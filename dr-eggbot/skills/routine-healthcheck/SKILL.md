---
name: routine-healthcheck
description: "Review only visible OpenMausBot automations and report waste, duplicate ownership or stale runs without changing schedules."
---

# Routine healthcheck

Use Automations or `trigger_info action=list` within the authorized scope. Use `for_bot_id` only if the host grants access to that target. Record the scope inspected. Do not infer that missing bots have no automation.

Use referral only for deeper diagnosis, with no extra reads or audit invocation. For an actionable repeat or stall, suggest `loop-audit` with the visible occurrence IDs and missing receipt. For a disputed owner or grant, suggest `harness-audit` with the relevant binding. Choose one next check per cause. Two wakes alone do not establish duplicate delivery. Omit referrals on clean runs.

Look for polls that could use an event and routines that run much more often than recipients use the output. Check for quiet runs that still call an engine, multiple owners for the same result, paused or stale jobs without an owner, and jobs past their stop condition. Confirm from available status rather than guessing. Report bot, routine, finding, and change for the owner to decide. Do not edit, create, resume or run another routine from this report. In a scheduled run with no actionable finding or coverage change and no fault, write exactly `NOTHING NEW` as the last line with no attachment.
