---
name: department-handoff
description: "Hand off or resume a task once, with one accountable bot, an assignment ID and a verifiable result."
---

# Department handoff

## Single-Hop Fast Path

If the current bot can finish a small read or edit task in under 2 minutes with its existing permissions, do not open a `coordinate_bots` handoff. Complete the task and return the result in the same turn.

This fast path does not apply when an active playbook or skill requires a different bot. Examples include a specialist required by the `department-gated-delivery` playbook and an [independent reviewer](../department-independent-review/SKILL.md).

For example, a user asks the bot to confirm a version in a README the bot can already read. The bot opens the README and replies with the version and file path in the same turn, without calling `coordinate_bots`.

## Handoff procedure

Use one authorized task brief. Name one accountable owner. State the outcome, exclusions, permitted inputs, exact output, and how to verify it. Name the writable target or mark the task read-only. State the side effects and when to stop. Give each concurrent writer a separate target.

Send only the minimum authorized artifact, preferably a reference to the brief or current result. Add at most five lines that explain what changed, what decision is needed, and any blocker. Include only what the recipient needs to act or decide next. Do not repeat the thread. Apply the same cap when returning a result or resuming work. If the recipient cannot read the minimum needed evidence, stop or ask for an approved excerpt.

Use native `coordinate_bots` with a peer from `list_bots`, or an existing Team Cloud Board item if that is how the work was assigned. Keep the receipt or item ID and use only that route. Distinguish tasks that are sent, running, waiting on a person, failed, or done. Accept a result only after checking the requested evidence and artifact version.

If the work came through Team Inbox, use the same item and its review thread; do not open a parallel `coordinate_bots` handoff. On hosts that route eligible delegated questions to the assigning bot, answer only within existing authority. Leave restricted decisions to the authorized person.

On resume, use `assignment_status` or the existing room item. If busy, waiting, or already complete, do not open a duplicate. If the result is uncertain, reconcile the destination using a receipt or stable ID before any further write. Before retrying, confirm that the previous attempt can no longer write and that the authorized retry path permits a retry. Send the same request to the same target. Use only one native retry path, not a Board retry plus a separate incident retry. If ambiguous, pause and report the partial result. Stopping a task does not undo its side effects. Do not let a late result change a newer decision.
