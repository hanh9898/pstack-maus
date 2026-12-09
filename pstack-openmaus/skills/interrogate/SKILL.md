---
name: interrogate
description: "Use for \"interrogate\", \"adversarial review\", \"multi-model review\", \"challenge this\", \"stress test this code\", \"find blind spots\", or \"tear this apart\". Adversaries try to break a change or design, and only findings proven by a run survive."
---

# Interrogate (OpenMausBot)

Adversaries try to break a change or a design. A finding survives only when an actual run proves it. Report the findings; do not apply fixes to the target branch.

## Frame

1. **Scope:** use what the user names. Otherwise take the current branch diff from its merge base with the repository's default base branch through the working tree.
2. **Intent:** restate the intent using the **in-your-own-words** skill from the user's message, commits, and PR/MR description. Ask the user if intent is unclear.

## Fan out

Run **arena** Phase A (steps 3–4) and Phase B via `openmausbot-harness`, with these rules:

- Honor active department boundaries: if a read-only reviewer bot owns independent review, keep the main repository clean and give any adversary that needs to execute repro scripts its own isolated scratch directory or temporary git worktree (copying uncommitted changes into the isolated tree — never mutating the active checkout).
- If only a read-only pass is permitted, run proof commands that do not modify tracked files (e.g., running tests, probes, or scripts in `/tmp`).
- Give each adversary (separate bot, fresh `start_thread`, or distinct adversarial angle) the scope, the restated intent, and this brief:

> Break this change. Prove each finding with a run against the real code: a failing test, a repro script, or command output showing wrong behavior. For a design or plan, run a prototype or probe the current tree. Keep any repro files strictly inside your isolated scratch dir or worktree. Report each finding with a title, the exact command, the output it printed, and the output the intent requires. Leave out anything you did not run (style, naming, speculative risks). "No findings" is a valid result.

## Verify

Verify each reported finding by rerunning its exact command yourself against the target head/tree (**principle-prove-it-works**). Keep a finding only when the output reproduces the failure and the failure violates the stated intent. Drop everything else and merge findings that share one root cause.

Skip **arena** Phases C, D, and E: different adversaries uncover different failures, so the verdict keeps every verified finding rather than picking one winner.

## Output

- **Intent:** the restatement.
- **Findings:** for each verified finding, the command, its output, how it breaks the intent, and which adversary/angle found it. Write `No verified findings` when none survive.
- **Dropped:** count of dropped findings per adversary/angle and why.
