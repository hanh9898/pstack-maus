---
name: swarm
description: "Fan out N parallel workers via OpenMausBot handoffs, threads, or boards, drain them, and return one consolidated report. Use for 'swarm this', parallel coverage, races, gauntlets, and exploration."
---

# Swarm (OpenMausBot)

Pair with `openmausbot-harness` and honor the active department's scope and approval rules.

## Start

Track one checklist entry per phase before launching anything:

1. Frame
2. Fan out
3. Aggregate
4. Report

## Phase A: Frame

1. State the done predicate and the artifact or report the swarm must return.
2. Choose the shape: partition into disjoint slices, race N workers on identical briefs, or mix both. For a race or mixed shape, declare `first pass`, `rank all`, or `best-of` up front.
3. Choose the execution path via `openmausbot-harness`:
   - **Department teammates:** check `list_bots` and delegate with `coordinate_bots` (`thread: "new"` for parallel independent slices).
   - **Same-bot parallel threads / user-triggered fan-out:** use `start_thread` or `burst` (when the user wants to review and trigger parallel items).
   - **Team Cloud Board:** use `board_add` only when the user asks to split onto a room board; plan an explicit return to the coordinator thread for synthesis.
   - **Single-worker fallback:** if parallelism is unavailable or denied, run the slices sequentially yourself and report that they ran serially.
   Respect each bot's configured model (`inherit-parent` in `~/.agents/pstack-models.md`) unless a model race explicitly assigns distinct models per arm.
4. Give each writing worker its own writable path or git worktree before fan-out (OpenMausBot handoffs do not auto-provision worktrees). When workers verify or measure commits, every brief names the exact commit SHAs. A measurement brief also names the method (sample count, what one sample is, order). Each worker records both in its result.

## Phase B: Fan out

Launch all N workers with self-contained briefs. Each brief includes: goal, scope, exact slice or race arm, permitted write path (or read-only), how to verify, and exact output shape.

Worker reports use `PASS`, `ISSUES`, or `BLOCKED` with concrete evidence. A worker that proves a defect reports `ISSUES` and lists every proven defect, not only the first.

Once `coordinate_bots` handoffs are accepted, end the turn rather than polling; OpenMausBot resumes the turn as results return. If a worker fails or drops out, follow incident recovery (at most 2 retries if transient) or proceed with N-1 and note the gap.

## Phase C: Aggregate

Read all terminal results. Reject any result that omits the required commit SHAs or measurement method from its brief, and request one focused rework (`rework: true`) or re-run. After a second miss, record a gap — a gap never counts as a pass.

- For **coverage**, every required slice needs a verified result.
- For a **race**, apply the selection rule declared in Phase A (`first pass`, `rank all`, or `best-of`).
- Do not paste raw worker dumps into the final reply; link to workspace artifacts for bulk logs.

## Phase D: Report

Return one consolidated report with a result table, issue one-liners with evidence, any gaps or dropouts, and the race rule when used.
