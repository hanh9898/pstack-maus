---
name: automate-anything
description: "Turn a repeated task into an approved OpenMausBot skill, bot, Department, or routine in four phases: define the outcome, capture judgment from real examples, design observable feedback, and draft one native change."
---

# Automate anything

Run the first three phases strictly read-only (including no automation, profile, or memory write/propose calls). Start from a real recent example rather than abstract requirements.

## 1. Define the outcome

Ask: *"What should exist at the end that does not exist now?"* Identify:
- The recipient and visible proof of completion.
- The latest representative example and what must not happen.
- If the operator named a tool instead of an outcome, ask what artifact that tool is meant to produce.

Restate the desired outcome in their words and clarify only what is ambiguous. Keep one owner unless distinct permission boundaries or independent review justify multiple roles.

## 2. Capture judgment and recovery

Review one representative completed run and one exception/failure case. For each judgment call, record:
- The signal, the decision it changed, who owns that decision, and when to stop and ask the human.
- Which inputs each actor is permitted to see and which outputs may be shared.
- Unwritten shortcuts, retry rules, and undo/rollback steps (omit click-by-click transcripts; never include credentials or raw private material).

## 3. Close the loop

Define how the workflow proves it worked and stays safe on repeat runs:
- Recipient, observable proof at the destination (an acknowledgement is not proof of completion), failure signal, and who owns procedure changes.
- Before proposing any scheduled or event routine, inspect accessible routines for duplicate ownership. Prefer an event trigger over polling. Record one owner, timezone if scheduled, end condition, pause/rollback path, and quiet no-change output (`NOTHING NEW` with no attachment).
- For external writes, specify how the owner verifies the destination and reconciles uncertain outcomes before retrying.

At the end of phase 3, use an embedded check only if the examples leave a decision unresolved. For an uncertain write or repeat wake, use `loop-audit` L1/L4/L5 to distinguish attempt, effect and recovery. For conflicting ownership or authority, use `harness-audit` H1 on the relevant binding. Carry the resulting stop condition and evidence into phase 4. Leave an ambiguous external outcome for reconciliation. Never replay it to gather evidence.

## 4. Choose and review one native change

Pick the smallest native OpenMausBot unit that fits:
- **Skill** for reusable judgment on an existing bot (`writing-for-agents` + `bot-skill-assignment`).
- **One bot** for one accountable owner (`design-a-maus-bot`).
- **Department** for genuinely distinct scopes or independent verification (`design-a-maus-department`).
- **Routine** only when a real trigger needs unattended runs (hand off paused for [Routine rollout](https://github.com/hanh9898/pstack-maus/blob/main/pstack-openmaus/playbooks/routine-rollout.md)).

Show the exact diff and enabled state, and wait for the authorized operator before any write. If no approved write path is available, deliver only the Markdown design.
