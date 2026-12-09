---
name: department-shared-resources
description: "Isolate and clean up shared host resources (git worktrees, ports, containers, scratch dirs, and browser surfaces) when multiple Department bots run concurrently on the same machine."
---

# Department shared resources

Prevent concurrent bots in a Department from colliding on git checkouts, network ports, Docker memory, temp directories, or signed-in browser surfaces. Pair with `department-handoff` and `principle-separate-before-serializing-shared-state`.

## Isolation before launch

Before launching concurrent workers on the same host, assign each active work item its own disjoint envelope:
- **Code checkout:** dedicated git worktree and branch per work item (never share one dirty checkout between two writers).
- **Containers & ports:** unique project/stack name (e.g., `COMPOSE_PROJECT_NAME=<item-slug>`) and non-overlapping port block recorded in the item's state file.
- **Scratch & evidence:** dedicated output directory per work item so proof files never overwrite each other.
- **Browser / desktop surface:** serialize use of any single signed-in browser session or desktop app; keep one website on one surface for the whole task.

## Pre-flight resource check

Before starting heavy local test stacks, builds, or containers:
- Check free memory, disk space, and running containers/processes owned by completed items.
- If host resources are tight, pause launching new heavy runs and clean confirmed-idle stacks first rather than triggering out-of-memory failures mid-test.

## Safe teardown & leak control

- Tear down only the containers, processes, and scratch state created by the finished or aborted work item — never kill broadly by process name or remove another active bot's worktree.
- Preserve evidence artifacts outside torn-down containers/temp dirs and verify they remain readable after cleanup.
- Confirm resource reclamation directly (`docker ps`, `git worktree list`, `df -h`) before reporting cleanup complete.
