---
name: figure-it-out
description: "Design an auditable playbook when no narrower one fits: a large migration, an ambitious multi-part change, or work a human reviews after stepping away. Scales rigor to the task, runs a hypothesis loop, and logs decisions. Use for 'figure it out' or large cross-cutting work."
---

# Figure it out (OpenMausBot)

When a task matches no narrow playbook, design one. The deliverable before any code is the workflow itself: a sequence of phases that scales rigor to the task, runs the scientific method, and leaves a decision trail a human can audit after stepping away. Always honor the active department's approval stops and boundaries.

## Start

Open a checklist whose first item is to review the Principles section of **poteto-mode**, then add the phases below.

## Phase A: Frame

Ground first, then commit. Do not start execution until you can state:

- **Definition of done** as a falsifiable predicate (**principle-prove-it-works**).
- **Scope, quantified:** rough units and effort, plus blockers grounding surfaced.
- **Rigor level, biased high:** one-way doors and high blast radius get more gates; reversible low-stakes steps get less. Rigor means gates and artifacts, not "try harder".

Present the framing and tradeoffs before committing to a long run. Reversible in-scope work may proceed unless the active department requires an approval stop, and any multi-phase run earns one upfront checkpoint.

## Phase B: Design the workflow

Decompose into atomic, independently landable units. Sequence riskiest-unknown-first. Scaffold and verification come before features (**principle-foundational-thinking**).

- Build the verification harness before the work, with the pre-change baseline captured so checks read as "old value vs new value".
- For one-way-door design decisions, run **architect** (and **arena** if multiple shapes compete). Skip it for mechanical work whose shape is already concrete (**principle-laziness-protocol**).
- Decide what fans out via `openmausbot-harness`: parallelize only across clean seams, give each writer its own git worktree or writable path (**principle-separate-before-serializing-shared-state**), and respect each bot's configured model (`inherit-parent`). Do not over-fan.
- Write the designed phase list down so the human can review it.

Execute the design step by step under Phase C, logging each landed step in Phase D as it happens rather than writing the whole trail at the end.

## Phase C: Run the loop

Each unit is an experiment: state the hypothesis, make the smallest change, measure against the predicate on the real artifact, keep it if it advanced, revert it if it didn't (**principle-sequence-verifiable-units**).

- Verify by inspecting the real artifact, never a self-report. When something passes too easily, suspect the observation method before the system.
- Pair delegated work with an independent verifier (`openmausbot-harness`). If a worker games a gate, reset and harden the contract. If a gate itself is wrong, fix the gate in its own change rather than routing around it.
- Valid verdicts: `VERIFIED`, `NOT VERIFIED`, or `INCONCLUSIVE`. `INCONCLUSIVE` is never a pass.

## Phase D: Keep the audit trail

Log the run via **show-me-your-work**. Work big enough for `figure-it-out` usually warrants attaching or linking the decision trail alongside the PR/MR so reviewers can audit every pivot.

## Phase E: Verify and hand back

Check the whole against the Phase A predicate on the real artifact, not just the harness. Encode any recurring correction as a gate, lint rule, check, or script (**principle-encode-lessons-in-structure**).

**Reply:** the playbook designed, rigor level and why, decision-trail path, what is verified against the predicate, and what remains open.
