---
name: department-arena
description: "Run multi-bot competing solution bakeoffs across Department specialists or distinct configured models with isolated outputs, independent read-only cross-judging, and Chief synthesis into one decision packet."
---

# Department arena

Department-level counterpart to `arena`: leverage distinct OpenMausBot specialists (or separate threads on different models) to explore competing solutions for high-stakes, one-way-door decisions without locking into the first shape. Pair with `arena`, `department-independent-review`, `department-shared-resources`, and `department-approval-packet`.

## Phases

1. **Frame (coordinator):** state the single target artifact, shared grounding inputs, and a private 3–6 criterion rubric held back from candidates. Verify scope and writable paths via `department-scope`.
2. **Isolate & fan out:** provision one separate output directory or git worktree per candidate before handing off (`department-shared-resources`). Dispatch identical briefs via `coordinate_bots` (`thread: "new"`) or `start_thread` (2–3 candidates max to avoid token waste). Each candidate returns its artifact plus a short rationale naming rejected alternatives.
3. **Independent blind cross-judge:** once candidates settle, assign one read-only reviewer bot that did not author any candidate (`department-independent-review`) to score each candidate by neutral path label (`option-1`, `option-2`, …) against every rubric criterion and recommend a base.
4. **Synthesize & graft:** the coordinator reads every candidate end to end, reconciles its own rubric scores with the judge's, picks the most maintainable base, and manually folds in 1–2 strongest ideas from losing candidates under one coherent mental model (**principle-redesign-from-first-principles**). If candidates converge, ship the consensus; if they wildly diverge, tighten the frame and re-run.
5. **Verify & present:** verify the synthesized artifact on the real target (or package the competing prototypes into a `department-approval-packet` if a human design call is required) with a brief synthesis note citing base, grafts, rejections, and dropouts.
