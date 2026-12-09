# Department parallel sandbox run

Use this playbook when dispatching two or more specialist bots concurrently on the same machine or repository (Docker stacks, local ports, git worktrees, or browser checks). You need `department-shared-resources`, `department-handoff`, `department-state-contract`, and `poteto-mode` (`playbooks/worktree-cleanup.md`).

1. **Check host capacity first.** Inspect free memory, disk space, active containers, and existing git worktrees (`git worktree list`, `docker ps`, `df -h`). If capacity is tight, clean confirmed-idle stacks from finished work items before launching new heavy runs.
2. **Allocate disjoint envelopes.** For each concurrent work item, create and record in its state file (`department-state-contract`): its own git worktree and branch, unique container/compose project name, non-overlapping port block, and dedicated output/evidence directory. Serialize any step that touches a single signed-in browser or desktop app.
3. **Dispatch and verify in isolation.** Hand off each brief via `department-handoff` with its exact envelope paths and ports. Require each worker to capture proof artifacts outside ephemeral containers so evidence survives teardown.
4. **Tear down safely and confirm.** After each item settles (or aborts), tear down only the containers and scratch state belonging to that item's project name/envelope — never kill broadly by process name or remove another active bot's worktree. Confirm evidence still exists and verify reclaimed resources directly before closing the item.
