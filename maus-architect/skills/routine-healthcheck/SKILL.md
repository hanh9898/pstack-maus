---
name: routine-healthcheck
description: "Review only visible OpenMausBot automations and report waste, duplicate ownership or stale runs without changing schedules."
---

# Routine healthcheck

Use Automations or `trigger_info action=list` for the authorized scope; use `for_bot_id` only if the host grants that target. Record the scope inspected. Do not infer that missing bots have no automation.

Look for polls that could use an event, repeats much faster than the output is consumed, quiet runs still calling an engine, multiple owners for the same result, paused/stale jobs without an owner and jobs past their stop condition. Confirm from available status rather than guessing. Report bot, routine, finding, and change for the owner to decide. Do not edit, create, resume or run another routine from this report. In a scheduled run with no actionable finding or coverage change and no fault, write exactly `NOTHING NEW` as the last line with no attachment.
