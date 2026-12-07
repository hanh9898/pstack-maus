# pstack OpenMausBot add-on

Use [backnotprop/pstack](https://github.com/backnotprop/pstack) for `poteto-mode`, its principles, and skills such as `reflect` and `correct`. This add-on maps those workflows to OpenMausBot v0.1.198 and adds native coordination and creative proposals. It does not create bots, add rooms, or change access.

## Set up an existing bot

1. Install upstream pstack in the target bot's engine using that engine's installation instructions, or import the upstream skill folders you need. Keep upstream side files with their skills. Check that the target bot can load `poteto-mode` and the selected upstream skills.
2. In OpenMausBot Desktop, open the target **Bot Settings → Skills → Choose folder** and select one directory under [skills/](skills/) at a time. When folder import is unavailable, use the bot's skill import from a pinned GitHub skill-folder URL if offered. Review each skill and verify its files before enabling it. The daily-pick skills need Bun, `scripts/roll-daily-pick.ts`, and `references/creative-decks.md`; importing only `SKILL.md` is not enough.
3. Enable `openmausbot-harness` on bots using `poteto-mode`. Tell the bot to use `poteto-mode` with `openmausbot-harness` and the named playbook. Supply the file or its exact path in an authorized checkout. OpenMausBot v0.1.198 does not auto-register these standalone playbooks. Do not use **+ → Import… → Add** for the add-on folder.

Use [the harness guide](docs/harness/openmausbot.md) to choose the matching native tool. Installing a skill or opening a playbook grants no extra permissions.

## Skills

| Use | Skills |
|---|---|
| Translate pstack to native tools | [openmausbot-harness](skills/openmausbot-harness/SKILL.md) |
| Check scope and hand off work | [department-scope](skills/department-scope/SKILL.md), [department-handoff](skills/department-handoff/SKILL.md), [principle-guard-the-context-window](skills/principle-guard-the-context-window/SKILL.md) |
| Learn from shared work | [department-reflect](skills/department-reflect/SKILL.md), [department-knowledge-routing](skills/department-knowledge-routing/SKILL.md), [department-correct](skills/department-correct/SKILL.md) |
| Gate an automation rollout | [department-routine-gate](skills/department-routine-gate/SKILL.md) |
| Draft a creative proposal | [principle-of-the-day](skills/principle-of-the-day/SKILL.md), [prompt-of-the-day](skills/prompt-of-the-day/SKILL.md), [skill-of-the-day](skills/skill-of-the-day/SKILL.md), [playbook-of-the-day](skills/playbook-of-the-day/SKILL.md) |

Ask for a daily pick with no settings to see the choices, give settings such as “skill of the day, 3 mixed for dr-eggbot, spice 3”, or say “playbook of the day, surprise”. The pickers draw from 112 cards and then load only the context needed for the selected proposal. They do not apply changes. No scheduled daily-pick routines ship with the add-on.

## Playbooks

| Workflow | When to use it |
|---|---|
| [Reflect to creative upgrade](playbooks/reflect-to-creative-upgrade.md) | Turn upstream `reflect` findings from one session into testable drafts. |
| [Department reflect to creative upgrade](playbooks/department-reflect-to-creative-upgrade.md) | Turn verified patterns across shared work into scoped proposals. |
| [Department room delivery](playbooks/department-room-delivery.md) | Split a large room task, verify outputs, and report one result. |
| [Cross-Department request](playbooks/cross-department-request.md) | Ask another Department for one authorized outcome. |
| [Routine rollout](playbooks/routine-rollout.md) | Review, dry-run, approve, and verify a new or changed routine. |
