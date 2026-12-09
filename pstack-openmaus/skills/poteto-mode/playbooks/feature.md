### Feature

**You own the design. Plan, review, verify.** Stay in the lead; delegate implementation via `openmausbot-harness` when working in a multi-bot team, or own the diff cleanly with independent review separation when single-bot.

1. Trace the affected subsystem.
2. Run `architect` for the shape.
3. Write the throughput checkpoint as four checklist items. A dimension that genuinely does not apply (single file, no fan-out) keeps its item with `n/a: <reason>` rather than being dropped:
   - **Blocking first steps.** Gates run before fan-out.
   - **Independent workstreams.** Disjoint files, services, or layers parallelize. Shared writes serialize.
   - **Shared mutable state.** Default to splitting the target (the **principle-separate-before-serializing-shared-state** skill). Serialize only for real invariants.
   - **Smallest safe decomposition.** If one worker is best, name why.
4. Implement or delegate code-writing via `openmausbot-harness` (`coordinate_bots` / `start_thread`, respecting each bot's configured model / `inherit-parent`) with a specific scope: file paths, named data shape and its organizing structure per **principle-model-the-domain** (a state machine over scattered booleans, a table/registry over branching, a typed model over repeated shape assumptions — chosen before writing logic), and success criteria. When the implementation admits multiple valid shapes (error handling, abstraction layer, test structure), run **arena** so competing runs surface alternatives and a separate judge guards the pick. Keep review separation between author and verifier. Surgical edits, re-ground against source for upstream-derived files, port shared-primitive improvements to all consumers and verify each, commit in clean units.
5. Verify on the matching surface. "Inconclusive" or wrong-surface is not a pass. Flag it.
6. Organize into small, ordered commits. Stack follow-ups only when needed.
   Use the **principle-sequence-verifiable-units** skill: build, verify, and commit each small unit before the next.
7. If the design is contested, run `interrogate` before shipping.
8. Run **Opening a PR**.

Code-coupled work (one feature, one migration) goes to a single owner with the checkpoint inline. Parent-level fan-out is for slices that produce independent artifacts (audits, cross-subsystem investigations, competing experiments). Rewrite the checkpoint at phase boundaries. Use a fresh brief rather than chaining confused interrupts.

**Reply:** what you built, what you chose and why, the throughput checkpoint, open decisions. Tables for design alternatives.
