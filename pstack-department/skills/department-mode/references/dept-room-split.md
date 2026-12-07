# Split a room goal

Requires: `department-scope`, `department-handoff`, `department-workboard`. Resolve them by enabled name in the bot Skills list before using the workflow.

1. Keep the room’s goal in its original thread. Map work items by output and dependency; make shared-destination writes sequential or separate the destinations.
2. Use the Board only when available to this room; otherwise keep the single status note. Verify the earliest unblocked piece before opening a dependent one.
3. Return the merged evidence, still-blocked dependencies, and which item owns the next step. Do not claim success on a failed dependency.
