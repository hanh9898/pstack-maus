# Dr. Eggbot

Dr. Eggbot helps you design a bot or Department in OpenMausBot v0.1.198. It runs without pstack or the OpenMausBot add-on. Dr. Eggbot does not assume it can read private conversations or memory in another Department. It does not assume it can make changes there. The design process comes from [dr-eggbot](https://github.com/wiirhan/dr-eggbot/tree/9978716ff2ee47ea7a144b27c9b8b74df6f85832).

## Add a standalone bot

1. In OpenMausBot Desktop, select **+ → Import…**. Choose the folder that contains [bot.md](bot.md). Check that the preview shows one bot and two healthcheck routines, with no Department or connectors.
2. Select **Add** to create a standalone bot. The import uses the host's default approval mode. In the bot's approval settings, select **Ask** if you want to approve tool calls explicitly.
3. Review the skills and enable only the ones you want to use.
4. All routines start paused. Before enabling one, review its owner, timezone, schedule, and audience. Leave it paused if its skill is disabled.

## Optional pstack integration

When planning a new bot or Department, Dr. Eggbot asks whether the target should use upstream `poteto-mode`. If so, install pstack separately. Enable [the OpenMausBot harness and only the relevant add-on skills](../pstack-openmaus/README.md) on the target, then verify that the target can use them. Installing these skills does not grant Dr. Eggbot access to the target.

Both design workflows propose useful routines or explain why none are needed. Setup does not enable proposed routines. Use [Routine rollout](../pstack-openmaus/playbooks/routine-rollout.md) to approve and enable them.

## Ask for a design or memory review

- To design one bot, ask for a [profile or bot template](skills/design-a-maus-bot/SKILL.md).
- To design or change a Department, ask for a [template or exact diff](skills/design-a-maus-department/SKILL.md).
- Before importing a new draft, enable the [bot pre-mortem](skills/bot-pre-mortem/SKILL.md) skill and ask it to review the draft. The skill simulates three failures after 30 days of use and patches only the draft.
- To review shared memory, ask for a [concept review](skills/memory-curation/SKILL.md). Check the approved destination before you retire or reroute a source. Do not create proposals during a dry run.

To update an existing bot or Department, do not import the template again. The operator or authorized Chief applies the smallest approved change in the target scope and checks the result there. The standalone bot does not apply it.

Healthchecks report findings without making changes. When there is nothing to report, a scheduled result ends with `NOTHING NEW` and includes no attachments. The engine still runs, and the quiet result does not hide host faults. Each report covers only sources the bot can see.

## File disposition from dr-eggbot

| Upstream | OpenMausBot adaptation |
|---|---|
| `README.md` | This operator guide replaces it. |
| `LICENSE` | Preserve original [MIT license](LICENSE.md). |
| `bot/SOUL.md` | Replace with Dr. Eggbot's SOUL inline in [bot.md](bot.md). |
| `bot/README.md` | The upstream docs mention this file, but the pinned commit does not contain it. No file was copied. |
| `eggbot-getting-started` | Ask one question at a time and help the operator choose between a bot and a Department. |
| `automate-anything` | Keep all four phases. The first three are read-only. |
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
| `schedule_create` | Use Automations or authorized `trigger action=create, when=schedule`. The routines in the manifest start paused. |
| `schedule_update` | Use Automations or authorized `trigger action=update` with the ID you just read. Use the native controls to pause or resume the routine. Verify the result. |
| `list_agents` and `get_chat_history` | `list_bots` for reachable metadata. `session_search` for permitted sources only; private fleet history is intentionally not replaced. |
| `silentWhenIdle` | Quiet result prompt, not a configuration field. |
| `identity_source`, `mcpMode: inherit`, `welcome_message`, heartbeat/session binding, Grok transcript paths | No literal ports. Use native SOUL/profile, explicitly authorized apps, and routine results in their configured conversations. Do not assume a shared engine session or a fleet transcript directory. |
