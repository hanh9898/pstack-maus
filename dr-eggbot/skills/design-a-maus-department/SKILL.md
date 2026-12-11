---
name: design-a-maus-department
description: "Design a new or existing OpenMausBot Department with a Chief, scoped specialists, explicit routing, approval stops, independent review, and proof."
---

# Design an OpenMausBot Department

1. **Define boundaries and ownership.** Decide whether to design a new Department (`team.md`) or change an existing one (recording its exact ID). Name the outcome, the Chief, and each specialist's job plus anti-jobs. Assign disjoint writable targets, room membership, and least-privilege connectors. Check separately who each bot can contact, what it can read, and what it can change.
2. **Design the four Department operating pillars.** For any multi-bot Department, explicitly define:
   - **Independent review (`department-independent-review`):** separate authoring from read-only verification on pinned versions, with a rework cap (default 2 rounds) before escalating.
   - **State & handover contract (`department-state-contract`):** one structured state file per active item, thin overview table, silent side-thread handover to the Chief's main thread, and source-of-truth verification.
   - **Human approval checkpoints (`department-approval-packet`):** single escalation funnel via Chief with decision-first packets locking irreversible actions to exact approved versions.
   - **Drift & resource guards (`department-drift-guard`, `department-shared-resources`):** keep rules synchronized across `SOUL.md`, shared context, team memory, automations, and shared skills, and isolate concurrent worktrees/ports/containers.
3. **Scope skills cleanly (`bot-skill-assignment`).** Ask whether the Department uses the OpenMausBot-adapted `pstack-openmaus` suite (`poteto-mode`, `openmausbot-harness`, and `department-*` skills/playbooks). Assign each role only the skills its job requires (never the whole library), default pstack roles to `inherit-parent`, and keep generic multi-project skills separate from project-prefixed skills.
4. **Routine proposal.** Propose only useful wakes or explain why none are needed. Assign one accountable owner per outcome, explicit trigger or cron + IANA timezone, destination, required access, duplicate-wake check across bots, useful + empty dry-run checks, and pause path. Keep proposals paused and route activation through [Routine rollout](https://github.com/hanh9898/pstack-maus/blob/main/pstack-openmaus/playbooks/routine-rollout.md).
5. **Pre-mortem and safe rollout.**
   - **Review changed boundaries.** Trace all visible consumers of each changed shared resource. For new designs carry open risks into the pre-mortem. For an existing diff or unavailable pre-mortem, use an embedded check for unresolved rule drift (`prompt-audit` P2), shared writers or reviewer privileges (`harness-audit` H1), or uncertain join, cancellation or feedback (`loop-audit` L6/L8). Record scope gaps and the impacted IDs beside the change. Keep an unverified shared change advisory.
   - **New Department:** draft `team.md`, then run `bot-pre-mortem` (all 6 day-30 scenarios) on the draft before handing it to the operator for Import (if `bot-pre-mortem` is unavailable, label the draft as not pre-reviewed).
   - **Existing Department:** inspect scope via operator input or authorized `list_team_setup`. Deliver exact target IDs, ordered diff, current state, expected impact, and rollback steps. When working across Departments, Dr. Eggbot drafts only — the owner or authorized Chief applies approved changes (never call `propose_team_setup` during a dry run, and respect the 40-operation / 8-new-bot proposal cap).
6. **Verify live boundaries after approved rollout.** For design-only requests give the verification plan. After rollout, confirm Department ID, Chief/specialist roles, team rules, enabled skills, and actual tool access. Verify one permitted handoff, one cross-boundary refusal, and independent review separation. Report anything not observed.
