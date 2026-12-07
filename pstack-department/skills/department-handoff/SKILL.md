---
name: department-handoff
description: "Hand off or resume a task once, with one accountable bot, an assignment ID and a verifiable result."
---

# Department handoff

Keep the outcome, exclusions, permitted inputs, exact output and verification, one accountable owner, writable target (or read-only), side effects, and stop condition in one authorized task brief. Give each concurrent writer a separate target.

Send only the minimum authorized artifact, preferably a reference to the brief or current result, plus at most five lines of decision delta. Include only what the recipient needs to act or decide next; do not replay the thread. Apply the same cap on return and resume. If the recipient cannot read the minimum needed evidence, stop or ask for an approved excerpt.

Use native `coordinate_bots` with a peer from `list_bots`; keep its assignment or thread ID. Do not equate sent, running, waiting on a person, failed, and done. Accept a result only after checking the requested evidence and artifact version.

On resume, use `assignment_status` or the existing room item. If busy, waiting, or already complete, do not open a duplicate. If the result is uncertain, reconcile the destination using a receipt or stable ID before any further write. A retry says the same thing to the same target only after confirming the previous attempt cannot still write and the authorized retry path permits it. Use only one native retry path, not a Board retry plus a separate incident retry. If ambiguous, pause and report the partial result. Stopping a task is not undoing a side effect; do not let a late result change a newer decision.
