# Department room delivery

Use this when the person requests a room task with distinct work that can be split. Requires upstream `poteto-mode`, `openmausbot-harness`, `department-scope`, and `department-handoff`.

1. Name the room, the accountable coordinator, the outcome, and its verification. Use `department-scope` to check owners, reach, read access, and write authority separately. Keep a small job with one bot rather than delegating by default.
2. Break the work into outcomes with one owner each, distinct writable targets, proof, and explicit dependencies. Serialize any work that would touch the same record. Check the existing work first. In a Team Cloud room with Board tools, create the missing items once with `board_add`; keep the returned item IDs and use `needs` for dependencies. A Board item must not split itself. Otherwise use one checklist in the existing thread and assign authorized work through `coordinate_bots`. Use only one path per item.
3. Apply `department-handoff` to each brief and result. Distinguish awaiting a person, failed, pending, and done. Do not start work behind a failed prerequisite. Wait for native results without polling; reconcile receipts before any retry. Update the existing item or checklist rather than making a replacement.
4. Check each artifact and its version against the brief. Get independent read-only verification where required by the upstream playbook; mark missing review as unverified. The coordinator returns one result with evidence and names any work still blocked. Do not announce completion on a receipt alone.
