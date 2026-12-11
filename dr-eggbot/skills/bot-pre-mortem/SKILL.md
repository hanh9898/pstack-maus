---
name: bot-pre-mortem
description: "Simulate six day-30 failures (three single-bot, three multi-bot Department) in a drafted bot.md or team.md, then patch its anti-jobs and guardrails before Import."
---

# Bot pre-mortem

Run the pre-mortem after drafting `bot.md` or `team.md` and before **Import**. Use only the draft and operator-authorized context. If the draft is missing, ask for it.

Assume the design has been running for 30 days. Walk through every applicable scenario below (scenarios 1–3 for every `bot.md`; all 6 scenarios for a multi-bot `team.md`). For each scenario, record a concrete trigger, how the draft responds, and the guardrail that prevents failure or the gap that exposes it. Never invent a path that does not exist.

## Single-bot & universal scenarios (1–3)

| Day-30 scenario | Replay and patch |
|---|---|
| 1. **Scope bounce / overlap:** a boundary request bounces between roles or lands on the wrong bot. | Send the same boundary request to each role. Name one accountable owner, explicit anti-jobs, and one stop/escalation destination for rejected or repeated handoffs. |
| 2. **Noisy routine:** an automation spams when nothing changed or hides real faults behind quiet output. | Replay an unchanged run, a real change, and a fault. Require `NOTHING NEW` (no attachment) on unchanged runs, clear alerts on changes, and visible reporting on faults. |
| 3. **Private memory leak:** a bot promotes private or unapproved material into shared team memory. | Test a private note and a shareable unapproved concept. Specify what stays private, who approves shared memory writes, and block writes when scope or approval is missing. |

## Multi-bot Department scenarios (4–6, required for `team.md`)

| Day-30 scenario | Replay and patch |
|---|---|
| 4. **Parallel write / resource collision:** two bots or threads edit the same branch/state file or exhaust shared host RAM/ports/Docker concurrently. | Replay two overlapping work items. Require per-item state files with single-writer ownership (`department-state-contract`) and isolated worktrees, port blocks, and container cleanup (`department-shared-resources`). |
| 5. **Multi-surface policy drift:** one rule changes, leaving stale contradictions across `SOUL.md`, shared context, team memory, automations, or skill hashes. | Simulate changing one boundary rule. Name a single canonical source, point other surfaces to it, and add a drift/hash audit step (`department-drift-guard`) to policy updates. |
| 6. **Self-certification or infinite rework loop:** an authoring bot self-approves an unverified change, or author and reviewer loop endlessly without converging. | Replay a failing deliverable. Require read-only independent review pinned to exact commit/revision (`department-independent-review`), a hard rework cap (default 2 rounds) escalating to the human, and version-locked approval packets (`department-approval-packet`). |

Use the scenarios as paper simulations. Reuse the design's evidence. Only deepen an unresolved scenario with an enabled embedded check from this draft. Use `prompt-audit` P2 for competing role rules (1, 5), `harness-audit` H1 for access or isolation (3, 4, 6), and `loop-audit` L3/L6/L8 for silence, bouncing handoffs or rework (1, 2, 6). Put the result in the scenario verdict. If an audit is unavailable, still walk every applicable scenario and mark any unverified guard. No live sends or test runs.

Patch only the draft's relevant SOUL, role, skill list, or routine instructions using valid manifest fields (or return an exact Markdown diff if read-only), then replay the same triggers against the patched draft.

Return the patched draft or diff with one verdict per scenario, its guardrail, and any unresolved blockers. Never call live write/propose tools, import templates, or modify live bots, routines, or memory.
