---
name: how
description: "Use for \"how does X work\", code walkthroughs before changing something, and placement / ownership / layering questions (\"where should this live\", \"which package owns this\", \"is this the right layer\"). Explains subsystem architecture, runtime flow, and onboarding mental models. Use why for motivation."
---

# How (OpenMausBot)

Explore the codebase (read-only) to answer "how does X work?" and ownership/layering questions.

If the scope is ambiguous, state your interpretation and explore. The user can redirect.

## 1. Explain

Explore and explain in one focused read-only pass. For large subsystems where keeping the main thread clean helps (**principle-guard-the-context-window**), you may run a fresh read-only thread via `openmausbot-harness` (`start_thread` or `coordinate_bots` with `consult: true`); otherwise explore directly. Follow this brief:

> You are writing an architectural explanation for a senior engineer. Explore the codebase read-only and write an explanation that a senior engineer unfamiliar with this area can read and walk away with a solid mental model — architecture, data flow, ownership boundaries, file/symbol references, and gotchas — well enough to start working in it confidently.

## 2. Present

Present the explanation clearly with concrete file and symbol citations. Keep edits light when summarizing a delegated pass so you do not strip cited evidence.
