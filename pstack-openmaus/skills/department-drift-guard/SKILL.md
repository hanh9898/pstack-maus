---
name: department-drift-guard
description: "Detect and prevent stale rules, contradictory instructions, hash mismatches, and project-specific leaks across all surfaces of an OpenMausBot Department."
---

# Department drift guard

When a Department updates a rule, ownership boundary, or shared skill, stale copies linger across bots unless every surface is checked together. Pair with `department-scope`, `department-correct`, and `principle-encode-lessons-in-structure`.

## Five surfaces to audit together

Every Department policy or role change must be checked across all authorized surfaces:
1. **Bot standing instructions (`SOUL.md`)** for every affected specialist and Chief.
2. **Department shared context** compared against its canonical source document.
3. **Accepted team memory** (`session_search` with `scope: "team"`) for superseded facts that need `propose_team_memory` update or `forget`.
4. **Automations** (`trigger_info`) for instructions referencing retired owners, schedules, or procedures.
5. **Shared skills library & upstream sync** (`~/.openmausbot/skills-library/` and local `pstack-maus` checkout if present): valid YAML frontmatter, `sha256` hash parity with `index.json`, intact cross-skill/file references, zero project-specific rules leaked into generic multi-project skills, upstream parity (`bun scripts/sync-pstack.ts --check`), and local library parity (`bun scripts/install-local.ts --check`).

## Procedure

1. **One source of truth.** Name the canonical file or note that owns each rule; replace duplicated prose on other surfaces with short pointers.
2. **Encode retired patterns as checks.** Maintain a compact list of banned/retired phrases or ownership patterns and run an automated drift script (exit non-zero on match) rather than relying on manual rereads.
3. **Audit before and after edits.** Run the drift and skill-lint checks before claiming any rule or skill change is complete, and read back live configuration state (enabled skills, hashes, automation state).
4. **Respect ownership.** Report exact file/line diffs and the accountable owner for every surface you cannot edit directly; never silently modify another Department's files or profiles.
