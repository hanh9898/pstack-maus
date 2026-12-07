---
name: department-mode
description: "Route a multi-bot OpenMausBot request to a Department playbook or keep it with one bot."
---

# Department mode

Use this skill when the request mentions a Department, needs more than one owner, or asks for a Department playbook.

1. State the outcome and name the person or bot that owns it. If one owner can handle a small task, keep it there. Do not open a room or delegate it.
2. Before sending work across bots, rooms, or Departments, check permissions with the enabled `department-scope` skill. Find it by name with `skills_list`. Do not guess its path. If you cannot confirm it is enabled, stop before crossing the boundary.
3. Choose one playbook for the next decision. Before opening it, confirm that this bot's Skills list shows the router and all required skills as enabled. Use `skills_list` if available. If you cannot verify that a required skill is enabled, stop and tell the operator which skill to review. Do not read a disabled skill or its references to bypass the setting.
4. If the host lacks a tool, use the playbook's documented alternative or return a plan within the available scope. Do not report work as complete because a handoff, proposal, or schedule was accepted.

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
