# Update or roll back the pack

Requires: `department-scope`, `department-release`, `department-review`. Resolve them by enabled name in the bot Skills list before using the workflow.

1. Pin the intended release and compare installed IDs, playbooks, skills and local edits. Use [dept-setup](dept-setup.md) only when the operator actually wants a new Department.
2. Agree on an exact diff, preimage and what cannot be changed in place. Apply the authorized subset after review and do not replace the current Department.
3. Read back, verify a matching task, and use only the agreed rollback path if needed.
