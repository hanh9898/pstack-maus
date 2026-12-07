---
name: design-a-maus-department
description: "Design a new or existing OpenMausBot Department with a Chief, scoped specialists, explicit routing and proof."
---

# Design a maus department

1. **Identify the target.** New Department or diff to an existing ID? Define outcome, Chief, each specialist's job/anti-job, distinct writable targets, room membership, least-privilege skills/connections and escalation when unavailable. Define reach separately from read and write authority.
2. **Draft.** For a new Department give the operator a `team.md` with a named leader and role assignments. For an existing one, work from operator-provided scope or `list_team_setup` only where its surface and permissions allow. Draft the exact operations with target IDs, order, preimages, impact and rollback. No Chief role or connector grant by implication from installing Architect.
3. **Review and apply in the right scope.** Standalone Architect plans only across Departments. An owner or authorized Chief applies the approved diff from within the correct context with native settings or, where supported, `propose_team_setup` (at most 40 operations and 8 new bots per proposal). Do not call this tool during dry-run: even a tool named “propose” can have effects. Do not bypass refusal through another bot or connector.
4. **Read back and verify.** Confirm the Department ID, Chief/roles, team rules and effective tool access. Check one allowed handoff, one refused crossing and independent review when needed. Keep source Departments and data unchanged unless another authorized, explicit operation covers them.
