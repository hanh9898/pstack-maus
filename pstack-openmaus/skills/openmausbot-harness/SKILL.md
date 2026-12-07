---
name: openmausbot-harness
description: "Run upstream pstack poteto-mode on OpenMausBot using native handoffs, room boards, skills, approval and session tools."
---

# OpenMausBot harness

Use the upstream `poteto-mode` playbook and principles. Translate runtime operations, not their safeguards. Resolve skills by enabled name through `skills_list` or the target bot's Skills settings. Read the path the host returns, not another bot's workspace. Open one matching playbook from an authorized pstack or add-on checkout; standalone add-on playbooks are not registered by the host.

| pstack primitive | OpenMausBot v0.1.198 |
|---|---|
| Task or background worker | Check the exact peer in `list_bots` and the room via `list_room_targets` when needed. Use `coordinate_bots` for assignments, or `consult: true` for advice without action. End the turn after an accepted assignment; a result resumes it. Use `assignment_status` only if status is needed later, not to poll. |
| Todo list and dependencies | In a Team Cloud room where Board is offered, use `board_list` before splitting and `board_add` for user-authorized splits. Give each item one owner, proof, and dependencies via `needs`. Settle the item you hold with `board_update`. A Board item cannot split itself or wake the original coordinator on completion; plan an explicit return to that thread for synthesis. Otherwise track steps in the current thread. |
| Isolated writers and independent review | Give each writer a distinct authorized path or worktree; the host does not create worktrees for handoffs. Assign verification to a different eligible bot with read-only scope. Consultation is not a test; if independent review is unavailable, report the gap. |
| Session transcript, models and decisions | Use only the active conversation and allowed project evidence. `session_search` is scoped; never substitute private fleet history. Use the target's native model and approval settings, not Cursor defaults. If a structured question tool is absent, ask in chat. |
| Scheduled follow-up | Read visible routines in Automations or with `trigger_info`; use [Routine rollout](https://github.com/hanh9898/pstack-maus/blob/main/pstack-openmaus/playbooks/routine-rollout.md) before approved activation. |

If the host does not offer the needed tool, or its permissions deny the action, keep permitted work local or report what is blocked. Do not reach around a denial or assign a task twice. Desktop **Add** creates a duplicate on repeated template imports, not an update.

See the [full harness mapping](https://github.com/hanh9898/pstack-maus/blob/main/pstack-openmaus/docs/harness/openmausbot.md) for details.
