---
name: principle-guard-the-context-window
description: "Keep multi-bot handoffs small and load Department playbook details only when needed."
---

# Guard the Context Window

Keep small tasks with one bot. For each authorized handoff, review request, result, or resume, send only the minimum artifact the recipient needs and at most five lines of decision delta. Prefer one permitted task, assignment, or artifact reference at the exact version. The delta is what changed, what decision is needed, and any blocker that affects the next step. Omit unchanged history, raw logs, and duplicate copies. Do not hide extra narrative in the artifact or use a link to get around access controls. If the minimum evidence cannot be shared, stop or request an authorized excerpt.

Keep long playbooks in reference files, not inline in `SKILL.md` or the template manifest. Declare the files in the manifest's `skillFiles`; keep the skill entry point to a short index, and keep any inline manifest trigger to a short route and enabled-skill check. OpenMausBot v0.1.198 can inject matching inline playbook content even when the linked skill is disabled. Verify that the router and required skills are enabled before opening a reference, then read only the workflow needed for the current decision.
