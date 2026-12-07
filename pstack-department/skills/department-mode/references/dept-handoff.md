# Hand off an existing job

Requires: `department-scope`, `department-handoff`. Resolve them by enabled name in the bot Skills list before using the workflow.

1. Locate the current task and any existing assignment; distinguish a new handoff from resuming one.
2. Use the handoff skill’s owner, brief and recovery rules. Read destination state before retrying a possible write; refer to the existing assignment where available.
3. Return its owner, assignment or thread reference, checkpoint, and observed result or next blocking action.
