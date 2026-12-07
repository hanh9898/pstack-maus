---
name: design-a-maus-department
description: "Design a new or existing OpenMausBot Department with a Chief, scoped specialists, explicit routing and proof."
---

# Design an OpenMausBot Department

1. Decide whether to design a new Department or change an existing one. For an existing Department, record its ID. Define the outcome, the Chief, and what each specialist does and must not do. Specify separate write targets, room membership, only the skills and connectors each role needs, and when to escalate if something is unavailable. Check separately who each bot can contact, what it can read, and what it can change.
2. For a new Department, draft a `team.md` with a named leader and role assignments. Check that `bot-pre-mortem` is enabled in the bot's Skills list, then run it on the draft before handing it to the operator for Import. If the skill is disabled, missing, or unknown, do not open it; label the draft as not pre-reviewed. For an existing Department, use scope details from the operator, or call `list_team_setup` only when the host offers it and the bot has permission. List the exact changes, target IDs, order, current state, expected impact, and rollback steps. Installing Architect does not grant a Chief role or connector access.
3. When working across Departments, the standalone Architect drafts changes but does not apply them. The owner or authorized Chief applies the approved diff inside the target Department. Use native settings or, where supported, `propose_team_setup`. Each proposal allows at most 40 operations and 8 new bots. Do not call `propose_team_setup` during a dry run because it can make changes. Do not bypass a refusal through another bot or connector.
4. Check the Department ID, Chief and other roles, team rules, and actual tool access. Verify one permitted handoff and one request the host denies across the boundary. Verify independent review when required. Leave source Departments and data unchanged unless an explicit, authorized operation covers them.
