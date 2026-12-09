---
name: blast-radius
description: "Find what a change could break somewhere else before it ships, beyond the diff, and prove the one fact it's safe because of by running real code instead of writing it up. Use for 'blast radius of X', 'what could this break', or reviewing a small diff you don't trust."
---

# Blast radius

Before a change ships, check what it could break outside the diff. Use this skill alongside `how` and `why`. A list of callers is not enough. Look for failures that grep would miss.

## Don't trust your own writeup

Find the one or two facts the whole change's safety depends on and prove them by running real code. Rank each safety fact on this ladder and state where you stopped:

1. You said so (worthless alone).
2. You pointed at a real `file:line` or library source.
3. You traced the failure path step by step and proved that the failure is unreachable.
4. You ran a focused script or test against the real code that reports a failure if the claim is wrong.
5. You reproduced or verified the behavior in the running app or local stack.

## Steps

1. Read the full diff against the repository's base branch (commits, added/changed/deleted symbols, behavioral shifts).
2. Identify the single safety fact the change depends on most and test it first.
3. Look past grep: pinned library internals, JSON/CSV wire shapes, DB columns/constraints, migrations, batch jobs, feature flags, and downstream callers.
4. Separate confirmed risks (with `file:line`, likelihood, impact, and check command) from cleared items (what you verified and why it is safe).
5. Run a targeted test or script proving the core safety fact and capture real output.
6. For a wide or high-risk change, run `arena` or request an independent second-model/reviewer pass via `openmausbot-harness` (`start_thread` or reviewer teammate) rather than trusting a single pass.

## What to hand back

- **What it does:** Behavioral summary including non-obvious effects.
- **Core safety fact:** Statement, proof ladder level (1–5), and command output (or `unproven`).
- **Risks:** `file:line`, failure mode, likelihood/impact, and repro/check.
- **Cleared:** Checked areas and why they are safe.
- **Before merge:** Cheapest test or script that locks down the real risk.

Run prose through `unslop`, cite real code, and strip anything private before sharing externally.
