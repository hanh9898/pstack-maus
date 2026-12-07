---
name: department-mode
description: "Route a multi-bot OpenMausBot request to a Department playbook or keep it with one bot."
---

# Department mode

Use this skill when the request mentions a Department, needs more than one owner, or asks for a Department playbook.

1. State the outcome and the person or bot that owns it. For a small task with one owner, work in place; do not open rooms or fan out.
2. For work that crosses a bot, room or Department, use the enabled `department-scope` skill for the permission check. Find it by name via `skills_list`, not by guessing the path to another installed skill. If it is not enabled or cannot be checked, stop before crossing the boundary.
3. Pick the single playbook that owns the next decision. Open its file only after checking the router and the listed skills are enabled in this bot's Skills list (`skills_list` if available). If any prerequisite is disabled, missing, or cannot be checked, stop and tell the operator which skill to review. Never read a disabled skill or reference to work around its switch.
4. If the host lacks a tool, use the playbook's documented fallback or return a scoped plan. An accepted handoff, proposal or schedule is not a completed result.

| Ask | Read |
|---|---|
| Set up the pack | [dept-setup](references/dept-setup.md) |
| Decide ownership and scope | [dept-intake](references/dept-intake.md) |
| Hand off or resume an existing job | [dept-handoff](references/dept-handoff.md) |
| Split a room goal | [dept-room-split](references/dept-room-split.md) |
| Obtain an independent verdict | [dept-review](references/dept-review.md) |
| Find a recurring failure | [dept-reflect](references/dept-reflect.md) |
| Correct an approved failure class | [dept-correct](references/dept-correct.md) |
| Request work across Departments | [dept-cross-team](references/dept-cross-team.md) |
| Put a recurring job into operation | [dept-routine-rollout](references/dept-routine-rollout.md) |
| Update or roll back | [dept-upgrade](references/dept-upgrade.md) |
