---
name: department-handoff
description: "Hand off or resume a task once, with one accountable bot, an assignment ID and a verifiable result."
---

# Department handoff

For an authorized handoff, send a brief with the outcome, exclusions, permitted inputs, exact output and verification, one accountable owner, the writable target (or read-only), and the stop condition. Give each concurrent writer a separate target. Identify any operation with an external side effect.

Use native `coordinate_bots` with a peer from `list_bots`; keep its assignment or thread ID. Do not equate sent, running, waiting on a person, failed, and done. Accept a result only after checking the requested evidence and artifact version.

On resume, use `assignment_status` or the existing room item. If busy, waiting, or already complete, do not open a duplicate. If the result is uncertain, reconcile the destination using a receipt or stable ID before any further write. A retry says the same thing to the same target only after confirming the previous attempt cannot still write and the authorized retry path permits it. Use only one native retry path, not a Board retry plus a separate incident retry. If ambiguous, pause and report the partial result. Stopping a task is not undoing a side effect; do not let a late result change a newer decision.
