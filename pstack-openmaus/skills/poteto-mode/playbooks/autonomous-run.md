### Autonomous run

**You own the exit condition. Define done, then drive to it without stopping (within the active department's approval stops).**

1. State the exit condition as a checkable predicate before the first iteration (tests green, repro fixed, all N PRs/MRs ready or merged, pixel-diff zero).
2. Pick the wake mechanism using OpenMausBot's native tools (`openmausbot-harness`): use `wait_until` for an observable condition (CI finishing, a file appearing, a peer finishing), `check_back` for a timed re-check in a user-started chat, or an authorized automation via `trigger` (following `department-routine-gate` when in a department). Never run sleep/poll loops inside shell commands.
3. In each iteration, make the smallest change the evidence justifies. Verify it against the predicate. Commit changes that move the result toward the exit condition. Revert speculative changes and discard changes that do not help.
   Sequence the work via the **principle-sequence-verifiable-units** skill, verifying each unit before the next instead of batching checks at the end.
4. Mid-run discoveries that support the goal are yours within scope. Address broken skills, related bugs, flaky verifiers, review noise, tooling failures, orphaned follow-ups, and fixable drift yourself via `poteto-mode`. Put out-of-band fixes in their own PR/MR or report them if outside scope. Do not park reversible in-scope work for the human unless an active department checkpoint requires a stop. Surface irreversible actions, genuine product or preference calls no experiment can settle, or a real dead end. Keep the predicate as the main drive, and return to it after each side fix.
5. Use **show-me-your-work** to log one row per iteration. Record what changed and whether it moved the result toward the exit condition.
6. Stop when the predicate is met. A plateau is not a stop, so keep going and pivot your approach to push past it. Surface a genuine dead end rather than spinning, and never relax the predicate to declare victory.

**Reply:** the exit condition, iterations run, what landed, what was discarded, final predicate state.
