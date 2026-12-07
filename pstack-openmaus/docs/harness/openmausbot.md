# Run pstack on OpenMausBot

This reference applies to [OpenMausBot v0.1.198](https://github.com/milind-soni/OpenMausBot/tree/v0.1.198). On the bot doing the work, load `poteto-mode` from [upstream pstack](https://github.com/backnotprop/pstack) and the [OpenMausBot harness skill](../../skills/openmausbot-harness/SKILL.md). Keep the upstream playbook's step order, evidence requirements, and approvals.

| In pstack | Native equivalent or fallback |
|---|---|
| Select a playbook and track steps | Open one `playbooks/<title>.md` in the authorized upstream or add-on checkout. Copy the steps into the current task or thread checklist. Standalone add-on playbooks do not become native triggers when skills are imported. |
| Locate and launch a worker | Use `list_bots` to check eligibility. For another room, use `list_room_targets`. Assign work with `coordinate_bots`. Give the worker one brief with the exact deliverable and permitted write target. A consultation is advice only. Use `post_to_room` for notices, not assignments. |
| Background results and resume | Keep the assignment receipt. End your turn once the assignment is accepted. The result resumes your turn. Use `assignment_status` to answer later status questions, not to wait within a turn. Request focused rework only after the previous attempt settles. Verify outcomes separately from delivery receipts. |
| Team Cloud Board | Use `board_list` to find existing items. In an eligible room, use `board_add` only when the person requests a split; give each item a stable key, brief, named `for` bot, and `needs` referring to batch keys or existing item IDs. `board_update` settles the item you hold without waking the original coordinator. Plan an explicit return to the original thread for synthesis, or use `coordinate_bots` instead if synthesis must resume automatically. A Board item cannot create children; failed or cancelled prerequisites do not count as complete. Do not assign a task on both routes. |
| Worktrees and independent review | Handoffs do not provision Git worktrees or change permissions. Provide separate writable paths first, or serialize edits. Use a distinct authorized reviewer for independent verification. Mark missing review as unverified. |
| Roles, models and questions | Use the target bot's native model selection and available engine capabilities. Do not assume Cursor flags. Ask a focused question in chat if no structured question tool is offered. |
| Transcript and scope | Use supplied context or `session_search` within the visible session and authorized sources. State inaccessible coverage. Never search another bot's private files to complete a reflection. |
| Skills, memory, and SOUL | Resolve enabled names with `skills_list` (or Bot Settings → Skills). Read the returned skill path, including for side files. Use [Department knowledge routing](../../skills/department-knowledge-routing/SKILL.md) for shared findings. Owners review exact changes to target skills, memory, or profiles. A tool named “propose” can write; do not call it in a dry run. |
| Recurrence | Use Automations or authorized `trigger_info` to inspect before any reviewed change. See [Routine rollout](../../playbooks/routine-rollout.md) for the activation gate. |
| Template installation | **Add** creates a new copy on each template import, including the same ID or a new release. To update a target, use authorized settings or an approved exact change. |

If there is no native equivalent, do the work you can do locally within your permissions. Say what you cannot delegate or verify. Do not bypass a host denial.
