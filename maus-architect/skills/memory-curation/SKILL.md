---
name: memory-curation
description: "Audit and consolidate durable Department concepts without exporting private context or changing memory during a dry run."
---

# Memory curation

Use the three conceptual playbooks in order: [audit existing memory](references/audit-memory.md), [consolidate into one concept](references/consolidate-concepts.md), [retire or reroute sources](references/retire-or-reroute.md).

When reviewing another Department, the standalone Architect plans changes but does not apply them. Use authorized sources or permitted operator summaries. Never collect raw private content. Searching accepted notes does not prove you saw all memory. Keep proposals, local work, private preferences, and logs separate from accepted Department concepts.

During a dry run, do not call any tool that can change memory. This includes `propose_team_memory`, which can apply a change immediately if the caller has permission. Apply a specific change only after the target owner or Chief approves it separately. An authorized caller must apply it from within the target Department. `propose_team_memory` has no option to select another Department or provide an `expectedRevision` from the bot. An approval request is not an accepted change.
