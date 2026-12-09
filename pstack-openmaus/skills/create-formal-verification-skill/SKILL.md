---
name: create-formal-verification-skill
description: "Generate a project verification skill that formally verifies the code where a bug costs the most and tests reach the least, in any language, with whichever verification tool fits. Use for \"model-check this race\", \"prove this invariant\", or when concurrency, retries, state machines, parsers, or unsafe code need more than tests."
---

# Create a formal verification skill (OpenMausBot)

A test checks cases someone thought to write. Formal verification checks every case in a stated scope: every step interleaving in a model, every input up to a bound, or every input. This skill finds the part of the repo where that matters most, verifies one property of it, and leaves a project skill (in the repo's skill folder or `~/.openmausbot/skills-library/skills/` when requested) so future runs can check changes against that property. Write it for an agent reading it cold mid-change, and explain results so the user can act without learning the verifier's language.

## Choose the target from the code

Answer from the codebase, and ask the user only what you cannot observe. If the user named an area or bug, start there.

A good target is a promise the code makes where a break harms users and tests rarely reach the failure interleaving or edge case. Choose the strongest such target in the repo, not the easiest one.

## Let the question choose the tool

Pick the lowest-cost tool that answers the question: a model checker (TLA+ is the default for event ordering / concurrency / retries in any language), a code-level verifier / SMT checker (memory safety, overflow, data-structure invariants), or a proof assistant (unbounded properties). If no verifier fits the language, say so and test the real code with property-based / generated inputs rather than a hand model. Prefer tools the repo's developers can install and run, and state why you chose it.

## What makes it good

- **True to the code.** Every part of the model or proof maps to real files/functions a reviewer can open; indivisible model steps match indivisible code steps.
- **Able to fail.** Show each property failing on a broken variant of the code it guards (e.g., a removed check or reordered step).
- **Findings stay findings.** If current code breaks the property, report the counterexample in code terms. Never weaken the property to pass, and do not change product code unless asked.
- **Honest about scope.** State bounds, assumptions, and what is excluded.
- **Readable without the tool.** State the property and harm in one plain sentence each; narrate counterexamples in the code's words.
- **Cheap to rerun.** One command, pinned tool version, fast enough to run on every relevant change.
- **Kept in step with the code.** Record covered files/functions and the sync commit SHA so future runs detect code drift.

## Generate the verify skill

Write a project skill with valid YAML frontmatter (`name` and `description`) containing: coverage record, sync commit, exact run command, how to tell a real bug from modeling drift, and instructions to advance the sync commit only after re-verifying against the code. Use real repo paths and commands with zero placeholders.

If the check uses TLA+ or Lean 4, instruct the next run to render results with the **statechart** skill (refer to `statechart` by name — never copy its internal script paths or flags into the generated skill).

## Prove it before you hand off

Follow the generated skill once on a temporary scratch break of the real code to confirm it catches the violation, then revert the scratch break and confirm the baseline state returns. If stored in `~/.openmausbot/skills-library/skills/`, update `index.json` hash and run skill lint.

## Hand off

Report: what was verified, which tool was chosen and why, bounds/assumptions, findings in plain words, exact rerun command, and what remains uncovered. Point the user at **maintain-formal-verification-skill** for keeping the verification synced after later code changes.
