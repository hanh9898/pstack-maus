---
name: department-release
description: "Check installed Department content for drift before a targeted update or rollback without a second Add."
---

# Department release

Use the pstack Department operator guide at the same pinned commit as the installed package. The guide explains what the package installs and what the operator can change. The skill does not include the guide. If the operator has not provided the pinned source, ask for it.

Get the target Department and bot IDs from the owner. Record the installed release label, SOUL, skill names and status, attached playbook keys, and intentional local edits. Compare each part with the pinned target release. Keep local edits unless the owner specifies exactly what to replace. Do not use **Add** to update a bot or replace a skill just because the names match.

Apply only the changes the host supports for those IDs. If the host cannot change a part in place, leave it alone or propose a separate migration to a new identity. Check the affected parts again and run a task that uses them. To roll back, restore the selected parts from the reviewed copy of their previous state or use the host's backup or **Undo** if available. Do not remove the Department or its data as part of an update.
