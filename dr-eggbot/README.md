# Dr. Eggbot

Dr. Eggbot helps you design a bot or Department in OpenMausBot v0.1.198. It runs standalone without requiring pstack, and pairs cleanly with [pstack-openmaus](../pstack-openmaus/README.md) when you want full engineering and Department workflows. Dr. Eggbot does not assume it can read private conversations or memory in another Department, nor make changes there. The initial design process comes from [dr-eggbot](https://github.com/wiirhan/dr-eggbot/tree/9978716ff2ee47ea7a144b27c9b8b74df6f85832).

## Add a standalone bot

1. In OpenMausBot Desktop, select **+ → Import…**. Choose the folder that contains [bot.md](bot.md). Check that the preview shows one bot, 12 bundled skills, and two paused healthcheck routines, with no Department or connectors.
2. Select **Add** to create a standalone bot. The import uses the host's default approval mode. In the bot's approval settings, select **Ask** if you want to approve tool calls explicitly.
3. Review the 12 bundled skills and enable only the ones you want to use.
4. All routines start paused. Before enabling one, review its owner, timezone, schedule, and audience. Leave it paused if its skill is disabled.

## Optional pstack-openmaus integration

When planning a new bot or Department, Dr. Eggbot asks whether the target should use the OpenMausBot-adapted `pstack-openmaus` suite (`poteto-mode`, `openmausbot-harness`, and the `department-*` skills/playbooks). If so, enable only the [pstack-openmaus skills](../pstack-openmaus/README.md) each role needs (`bot-skill-assignment`), keep model config on `inherit-parent`, and verify the target can load them. Installing these skills does not grant Dr. Eggbot access to the target.

Both design workflows propose useful routines or explain why none are needed. Setup does not enable proposed routines. Use [Routine rollout](../pstack-openmaus/playbooks/routine-rollout.md) to approve and enable them.

## Ask for a design, skill audit, or memory review

- To turn a repeated task into a skill, bot, or Department, start with [eggbot-getting-started](skills/eggbot-getting-started/SKILL.md) or [automate-anything](skills/automate-anything/SKILL.md).
- To design one bot, ask for a [profile or bot template](skills/design-a-maus-bot/SKILL.md).
- To design or audit a Department (with independent review, state contracts, approval packets, and drift guards), ask for a [template or exact diff](skills/design-a-maus-department/SKILL.md).
- Before importing a new draft, run [bot-pre-mortem](skills/bot-pre-mortem/SKILL.md) (3 single-bot scenarios + 3 multi-bot Department scenarios) to patch anti-jobs and guardrails on the draft.
- To trim or standardize assigned skills per role, use [bot-skill-assignment](skills/bot-skill-assignment/SKILL.md).
- To review shared memory, ask for a [concept review](skills/memory-curation/SKILL.md). Check the approved destination before retiring or rerouting a source, and never call write/propose tools during a dry run.

To update an existing bot or Department, do not import the template again. The operator or authorized Chief applies the smallest approved change in the target scope and verifies the result there.

Healthchecks report findings without making changes. When there is nothing to report, a scheduled result ends with `NOTHING NEW` and includes no attachments. Each report covers only sources the bot can see.

## Run a read-only audit

Enable just the lenses you need. For the combined workflow enable all three. No pstack dependency, new routine or connector is required. For an existing bot, add the individual skill folders with their references and review their assignments. Importing the whole template creates a separate copy.

| Request | Use |
|---|---|
| Which instructions apply when a routine wakes this bot? | [prompt-audit](skills/prompt-audit/SKILL.md) |
| Who can publish or write shared memory, and under which identity? | [harness-audit](skills/harness-audit/SKILL.md) |
| Why did the same task run twice after a timeout? | [loop-audit](skills/loop-audit/SKILL.md) |

Try this with an authorized export.

> Run a full audit for bots A and B over the last seven days in Asia/Ho_Chi_Minh. Trace the morning report from shared instructions through permission checks and retries. Separate configured access, actual calls and confirmed deliveries. Give one proposed fix per cause and a test for each. Leave everything unchanged.

For a focused review name a shared resource, memory, routine, model migration or change since a baseline. Missing logs limit conclusions. Do not supply secrets or private conversations. Use routine-healthcheck for periodic triage and memory-curation for deciding where concepts belong.

### How other workflows use the audits

| Workflow | When an audit helps | What comes back |
|---|---|---|
| Getting started | An existing problem is already clear | Go straight to the matching review. Ordinary onboarding stays short. |
| Automate anything | Completion or ownership is unclear in a real example | One recovery condition or ownership check before choosing the change |
| Bot and Department design | A proposed change affects instructions, permissions or handoffs | A scoped check beside the affected field. New drafts carry open risks into pre-mortem. |
| Pre-mortem | An applicable scenario has an unresolved guard | An explanation inside that scenario's verdict |
| Skill assignment | Removing a skill might break a dependency or change access | Keep the disputed dependency visible for review |
| Memory curation | A concept changes authority, audience or downstream wake behavior | Flag the disputed entry before merging |
| Conversation and routine healthchecks | A recurring fault or actionable scheduling issue appears | Suggest a follow-up using existing evidence. No nested audit runs. |

For example, when a report times out after submission, the automation workflow can check recovery against the supplied example, then include a reconciliation step in its draft. It will not retry the submission. A missing audit limits that check only. A full audit remains an explicit request.

For existing installations, review the updated Architect instructions in [bot.md](bot.md) and update the workflow skills as well as the three audit folders. Preserve local profile edits, assignments and schedules.

## Bundled skills and disposition from upstream dr-eggbot

| Upstream / Skill | OpenMausBot v2.3 adaptation |
|---|---|
| `README.md` | This operator guide replaces it. |
| `LICENSE` | Preserve original [MIT license](LICENSE.md). |
| `bot/SOUL.md` | Inline in [bot.md](bot.md). |
| `eggbot-getting-started` | One question per turn; choose between a skill, one bot, or a Department. |
| `automate-anything` | Consolidated 4-phase workflow folding `find-the-goal`, `capture-the-process`, and `close-the-loop` (phases 1–3 read-only). |
| `design-a-maus-bot` | Single-bot `bot.md` or exact profile diff with `pstack-openmaus` + `bot-skill-assignment` integration. |
| `design-a-maus-department` | Multi-bot `team.md` or exact diff incorporating independent review, state contracts, approval packets, and drift/resource guards. |
| `bot-pre-mortem` | Expanded to 6 day-30 scenarios (3 universal + 3 multi-bot Department). |
| `bot-skill-assignment` | Role-scoped skill trimming with default-off rule for newly added library skills. |
| `memory-curation` | Audit, consolidate, and retire/reroute durable Department concepts (`references/`). |
| `transcript-healthcheck` | Authorized-sources-only recurring problem report (read-only). |
| `routine-healthcheck` | Visible-automations-only waste/overlap/stale report (read-only). |
| `prompt-audit` | Local extension for instruction precedence, context and tool wording. |
| `harness-audit` | Local extension for runtime bindings, capability and model review. |
| `loop-audit` | Local extension for state transitions, retries, joins and feedback. |
| `routines/*` | Paused `transcript-healthcheck` and `routine-healthcheck` in [bot.md](bot.md). |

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
