---
name: department-release
description: "Check installed Department content for drift before a targeted update or rollback without a second Add."
---

# Department release

Use the pstack Department operator guide at the same pinned source commit as the package for file-package behavior and operator actions. The guide is not installed as a skill reference; ask for the pinned source if the operator has not provided it.

Get the target Department and bot IDs from the owner. Record the installed release label, SOUL, names and status of skills, attached playbook keys, and intentional local edits. Compare with the pinned target release by part. Keep local edits unless the owner chooses an exact replacement; do not repeat Add to update one bot or swap a same-name imported skill blindly.

Apply only the changes supported by the host to those IDs. When no in-place operation exists, leave that part alone or propose an explicitly separate migration with a new identity. Re-read the affected parts and test the matching work path. Revert selected parts from the reviewed preimage or platform backup/Undo when available; do not remove an entire Department or its data as an update step.
