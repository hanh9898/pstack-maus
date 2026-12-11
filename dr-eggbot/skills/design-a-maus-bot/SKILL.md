---
name: design-a-maus-bot
description: "Design or review one OpenMausBot bot profile without silently changing it or granting access."
---

# Design an OpenMausBot bot

Ask whether the operator wants a new bot (`bot.md`) or an exact diff for an existing bot. Record its name, one job, and explicit anti-jobs (what it must not do). Name trusted sources, expected output, proof of completion, when it runs, and when it stops to ask. Limit skills, approval settings, model, and connector permissions to what the job needs (`bot-skill-assignment`).

Draft the design without applying it by default.

**Optional pstack integration.** Ask whether the target should use the OpenMausBot-adapted `pstack-openmaus` suite (`poteto-mode` + `openmausbot-harness`). If yes, list in the proposed assignment `openmausbot-harness`, `poteto-mode`, and only the specific `pstack-openmaus` skills the role actually uses, with `setup-pstack` defaulting roles to `inherit-parent` so the bot's native configured model applies. Keep generic multi-project skills separate from project-specific skills. If declined, keep the design runnable with native tools alone.

**Routine proposal.** Propose only useful wakes, or explain why none are needed. For each, name the owner, trigger or schedule with IANA timezone, output and audience, required access, duplicate check, one useful + one empty sample run, and pause path. Keep proposed routines paused and hand them to the operator for [Routine rollout](https://github.com/hanh9898/pstack-maus/blob/main/pstack-openmaus/playbooks/routine-rollout.md) before activation. Never create or enable a routine during design.

**Targeted review.** For a new draft, pass any open risks to the pre-mortem below. For an existing diff or unavailable pre-mortem, use an embedded check only on a disputed change. Match conflicting SOUL and shared rules to `prompt-audit` P2, a mismatch between job and grant to `harness-audit` H1, or uncertain routine completion to `loop-audit` L3/L5. Attach the result to the affected field. Preserve the pre-review gap if applicable. A proposed grant is not evidence of live access.

- **New bot:** draft `bot.md`, verify `bot-pre-mortem` is enabled, and run it on the draft before handing to an authorized operator for Import (if unavailable, label the draft as not pre-reviewed). A Chief may use `create_bot` for a specialist within its own section after explicitly reviewing inherited connected apps.
- **Existing bot:** record its exact ID and hand an eligible owner the exact diff for native profile settings or an authorized profile proposal. Never use **Add** to update an existing bot. Review skills separately on the target bot; never bypass skill permissions via another bot's local workspace.

After an authorized change, verify live name, purpose, scope, skills, model, and connectors. Test one allowed task and one out-of-scope refusal on disposable data, and report anything you could not check.
