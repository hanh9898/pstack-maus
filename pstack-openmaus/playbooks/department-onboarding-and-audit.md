# Department onboarding and audit

Use this playbook to stand up a new OpenMausBot Department for a project or run a periodic architectural audit on an existing Department. You need `design-a-maus-department`, `bot-pre-mortem`, `bot-skill-assignment`, `department-drift-guard`, `department-routine-gate`, and `routine-healthcheck`.

1. **Define crisp roles and non-overlapping boundaries.** Use `design-a-maus-department` to name the Chief and only the specialist roles justified by distinct tools, skills, or parallel lanes. Explicitly state each bot's anti-jobs, writable surfaces, and human approval checkpoints.
2. **Stress-test before rollout.** Run `bot-pre-mortem` on the drafted Department layout to simulate three realistic day-30 failures (context bloat, duplicate wakes, silent drift, or resource collisions) and patch the guardrails into the design before creation.
3. **Trim skills to each role.** Apply `bot-skill-assignment` so each specialist loads only the skills its job requires (keeping generic multi-project skills separate from project-prefixed skills) and verify library hashes and cross-references.
4. **Gate every automation.** Inventory all visible routines (`routine-healthcheck` / `trigger_info`) and run `department-routine-gate` to confirm one accountable owner per event, zero cross-bot duplicate wakes, quiet empty-run behavior, and approved schedules with explicit IANA timezones.
5. **Baseline live configuration.** Run `department-drift-guard` across all five Department surfaces, read back the live roster/skills/automations directly, and record the verified baseline so future audits detect drift immediately.
