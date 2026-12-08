---
name: principle-guard-the-context-window
description: "Keep multi-bot handoffs small and load Department playbook details only when needed."
---

# Guard the context window

Keep small tasks with one bot. For each authorized handoff, review request, result, or resume, send only the minimum artifact the recipient needs. Prefer one permitted task, assignment, or artifact reference at the exact version. Add at most five lines that explain what changed, what decision is needed, and any blocker that affects the next step.

Omit unchanged history, raw logs, and duplicate copies. Do not hide extra narrative in the artifact or use a link to get around access controls. If the minimum evidence cannot be shared, stop or request an authorized excerpt.

Open only the matching playbook from the authorized checkout. Resolve its prerequisite skills by enabled name through `skills_list` or the bot's Skills settings. Do not read a disabled skill by opening its path directly. Load only the reference you need to make the current decision.
