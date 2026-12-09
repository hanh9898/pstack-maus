---
name: arena
description: "Run N parallel candidates at the same task via OpenMausBot threads or teammates, cross-judge blind, pick a base, and graft the strongest parts of the losers into it. Use for 'arena this', 'throw it in the arena', or when one attempt at a non-trivial artifact would lock in the wrong shape."
---

# Arena (OpenMausBot)

Track one checklist entry per phase (Frame, Fan out, Cross-judge, Pick, Graft, Verify) before launching anything. Pair with `openmausbot-harness`.

## Phase A: Frame

Every candidate gets the same prompt, so the prompt is the contract.

1. State the artifact each candidate is producing.
2. Derive the rubric: 3–6 concrete gradeable criteria for what success looks like on *this* task. The rubric is the picker's tool in Phase D; candidates only see the task.
3. Choose the runners via `openmausbot-harness`:
   - Prefer distinct bots or separate threads (`start_thread` or `coordinate_bots`), ideally across different configured models or reasoning approaches when comparing design directions. Check `~/.agents/pstack-models.md` if present (`inherit-parent` means use each bot's native configured model in OpenMausBot).
   - If only one bot/model is available, run N independent threads (`start_thread`) or serial isolated passes with distinct design angles, and note that cross-model diversity was not available.
4. Give each candidate its own isolated writable output location (a separate git worktree where possible, otherwise `/tmp/arena-<slug>/candidate-<n>/`), per **principle-separate-before-serializing-shared-state**. OpenMausBot handoffs do not auto-create worktrees — create them first.

## Phase B: Fan out

Launch all N candidates in parallel (`coordinate_bots` with `thread: "new"`, `start_thread`, or `burst` when user-approved fan-out fits). Give each candidate the exact same task, the shared grounding path, its own output path, and instructions to produce the artifact plus a short rationale naming alternatives considered and rejected.

If a candidate fails or produces no output, proceed with N-1 and record the dropout.

## Phase C: Cross-judge

After all Phase B candidates settle, run one read-only judge that did not author any candidate:
- In a department with an independent reviewer bot, assign a read-only judging pass via `coordinate_bots` (or `consult: true`).
- Otherwise open a fresh read-only pass via `start_thread` (ideally on a different vendor's model than the parent).
- Present candidates by neutral path labels only (`candidate-1`, `candidate-2`, …), never by model or bot name. The judge scores each candidate on every rubric criterion and recommends a base. If no independent judge is available, note that Phase C was skipped.

## Phase D: Pick a base

Read every candidate end to end before picking. Score each against the rubric criterion by criterion (not holistic feel), and compare with the cross-judge when Phase C ran one. Agreement confirms the pick; disagreement signals bias or an ambiguous rubric — read both rationales before deciding.

Pick the base a future maintainer can extend most easily without breaking invariants. When two feel tied, prefer the cleaner boundary or smaller API (**principle-laziness-protocol**).

## Phase E: Graft

Walk each losing candidate once more for what is worth porting into the base (usually 1–2 ideas per candidate). Fold each graft in by hand (**principle-redesign-from-first-principles**) so the result stays coherent under one mental model. Do not paste mechanically.

If candidates converge on one shape, note the consensus and ship it with no graft. If they wildly diverge, Phase A was under-specified — reframe and re-run rather than averaging divergence.

## Phase F: Verify

Verify the synthesized artifact on the real target (**principle-prove-it-works**). If verification finds a problem the arena missed, either Phase A was wrong (reframe and re-run) or a candidate caught it and you missed the graft (return to Phase E). Never paper over it.

## Outputs

One synthesized artifact, plus a short synthesis note naming: the chosen base and why, the cross-judge's verdict (or that Phase C was skipped), each graft with its source candidate, what was rejected and why, any convergence or dropouts, and the verification result.
