---
name: design-a-maus-bot
description: "Design or review one OpenMausBot bot profile without silently changing it or granting access."
---

# Design an OpenMausBot bot

Ask whether the operator wants a new bot or an exact diff for an existing bot. Record its name, one job, and what it must not do. Name the trusted sources, expected output, and proof of completion. Say when the bot runs and when it asks for help. Limit its skills, approval settings, model, and connector permissions to what the job needs. Use a valid single-bot `bot.md` or a profile diff, not Cindy configuration.

Draft the design without applying it by default.

**Optional pstack.** Ask whether the target should use external `backnotprop/pstack` and its `poteto-mode`. If yes, specify upstream pstack plus `openmausbot-harness` from `pstack-openmaus` and only the add-on skills the job needs. Ask the target operator to verify enabled skills and required side files there. If unavailable or declined, keep the design runnable with native tools.

**Routine proposal.** Propose only useful wakes, or explain why none are needed. For each, name the owner, trigger or schedule and timezone, output and audience, required access, duplicate check, sample run, and pause path. Keep the routine paused. Hand the proposal to the operator for the add-on's [Routine rollout](https://github.com/hanh9898/pstack-maus/blob/main/pstack-openmaus/playbooks/routine-rollout.md) before activation. Do not call a tool to create or enable a routine during design.

- For a new bot, draft `bot.md`. Then check that the bot's Skills list shows `bot-pre-mortem` is enabled. Run it on the draft before handing it to an authorized operator for Import. If the skill is disabled, missing, or unknown, do not open it. Label the draft as not pre-reviewed. A Chief can use `create_bot` to create a specialist within its own section, but must explicitly review any inherited connected apps first. This does not grant the specialist a general Department assignment or Chief role.
- For an existing bot, record its exact ID. Ask an eligible owner to use the native profile settings or an exact authorized profile proposal. Do not use **Add** to update the bot. Review skills separately on the target bot. Do not use another bot's local workspace to bypass its skill permissions.

After an authorized change, check the bot's name, purpose, scope, skills, model, and allowed connectors. Use disposable tasks to check that it handles an allowed request and refuses an out-of-scope request. Report what you could not check.
