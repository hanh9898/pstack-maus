# Maus Architect

A standalone OpenMausBot v0.1.198 adviser, adapted from [dr-eggbot](https://github.com/wiirhan/dr-eggbot/tree/9978716ff2ee47ea7a144b27c9b8b74df6f85832). It does not need the Department pack or claim access to another Department's private conversations, private memory or write controls.

## Add and use

1. On Desktop, use **+ → Import…** and select this folder, which contains [bot.md](bot.md). Confirm one bot, no Department creation, no connectors and two healthchecks.
2. **Add** creates a standalone copy, not an update to an existing bot. File import uses the host's default approval mode; check the bot's approval settings and select Ask if you want explicit tool approvals. Review and enable just the skills you want. Both healthchecks arrive paused. Review each owner, timezone, cadence and audience before enabling; keep paused if the required healthcheck skill is off.
3. Ask for a specific outcome. For one bot, ask for [a scoped profile or bot template](skills/design-a-maus-bot/SKILL.md). For a Department, ask for [a template or exact diff to an existing Department](skills/design-a-maus-department/SKILL.md). The operator or authorized Chief in the target scope applies changes, not the standalone Architect. Apply and read back the smallest approved change to an existing target; do not Add it again to update.

For memory, ask for a [concept review](skills/memory-curation/SKILL.md): audit what is visible, consolidate a true reusable term or decision, and retire or reroute sources only after the approved destination is verified. Dry runs do not create proposals. Healthchecks report only; a quiet scheduled result ends with `NOTHING NEW` and no attachments. Quiet does not skip the engine call, hide host faults, or imply the bot could see all conversations or automations.

## File disposition from dr-eggbot

| Upstream | OpenMausBot adaptation |
|---|---|
| `README.md` | This operator guide replaces it. |
| `LICENSE` | Preserve original [MIT license](LICENSE.md). |
| `bot/SOUL.md` | Replace with the Architect's SOUL inline in [bot.md](bot.md). |
| `bot/README.md` | Mentioned upstream but absent at the pinned commit; no file copied. |
| `eggbot-getting-started` | Keep the one-question onboarding; add scope selection. |
| `automate-anything` | Keep the four phases; the first three are read-only. |
| `find-the-goal` | Keep outcome-first discovery and verification. |
| `capture-the-process` | Keep representative examples, judgment calls, and recovery. |
| `close-the-loop` | Keep feedback; add native triggers, scoped owners, and safe repeats. |
| `design-a-cindy-bot` | Replace with `design-a-maus-bot` and `design-a-maus-department`. |
| `transcript-healthcheck` | Keep as an authorized-sources-only report. |
| `routine-healthcheck` | Keep as a visible-automations-only report without schedule edits. |
| `routines/transcript-healthcheck.md` | Move to the paused conversation healthcheck in [bot.md](bot.md). |
| `routines/routine-healthcheck.md` | Move to the paused routine healthcheck in [bot.md](bot.md). |

## Cindy operations and fields

| Cindy | OpenMausBot v0.1.198 |
|---|---|
| `create_teammate` | Add a new bot template or use native UI. `create_bot` is Chief-only, for adding a specialist in scope; review connected apps inherited from the Chief first. For an existing Department use scoped `list_team_setup` and an authorized `propose_team_setup` when available. |
| `save_teammate_skill` | Import and review on the target or use the target bot's `skill_manage`. Chief action `teammates` can toggle skills in scope, not write another bot's skill. |
| `schedule_list` | Automations or `trigger_info action=list` under the caller's scope. There is no all-device private inventory. |
| `schedule_create` | Automations or authorized `trigger action=create, when=schedule`; the bundled defaults are manifest routines, initially paused. |
| `schedule_update` | Automations or authorized `trigger action=update` against a just-read ID; use native pause/resume controls and verify the result. |
| `list_agents` and `get_chat_history` | `list_bots` for reachable metadata. `session_search` for permitted sources only; private fleet history is intentionally not replaced. |
| `silentWhenIdle` | Quiet result prompt, not a configuration field. |
| `identity_source`, `mcpMode: inherit`, `welcome_message`, heartbeat/session binding, Grok transcript paths | No literal ports. Use native SOUL/profile, explicitly authorized apps, and routine results in their configured conversations. Do not assume a shared engine session or a fleet transcript directory. |
