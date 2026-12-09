---
name: bot-skill-assignment
description: "Use when assigning, auditing, or trimming library skills on OpenMausBot bots so each role carries only the skills it actually invokes."
---

# Bot skill assignment

Assigns which shared library skills each bot loads so every bot stays focused, fast, and free of bloated context. It does not edit skill contents and does not delete skills installed on disk.

## When to use

- Auditing or trimming a bot carrying too many unrelated skills.
- Wiring up skills for a new bot or Department (`design-a-maus-bot`, `design-a-maus-department`).
- Fixing a specialist bot missing the skills required for its role.

## Procedure

1. **Read current state.** Inspect each bot's current assigned skills via native settings (`app_settings` `bots.skills` `get` where authorized) and read `~/.openmausbot/skills-library/index.json` to verify which library skills exist and are `approved` with matching `sha256`.
2. **Map role to skills.** From each bot's profile (`SOUL.md`) and Department split, list only the skills that role genuinely invokes. Separate generic multi-project skills from project-prefixed skills (`<project>-*`) so generic advisers do not accumulate single-project rules.
3. **Enforce default-off for new skills.** When adding a new skill to `~/.openmausbot/skills-library/`, keep it unassigned by default (disabled for all bots). Assign it only to the specific bot(s) the operator explicitly names.
4. **Apply with approval.** Save each target bot's list via authorized native settings (`app_settings` `bots.skills` `set`, one bot per call) only after operator/Chief approval.
5. **Notify the Chief.** Inform the Department Chief (`coordinate_bots` or silent handover) so a running Chief does not overwrite the updated assignment with a stale list.

## Pitfalls

- Never assign the entire library to every specialist: large skill catalogs bloat initial context and blur triggering.
- Changing a bot's assigned library list does not remove workspace-local or machine-installed skills — report that distinction accurately.
- Never claim an update succeeded without reading back the live assigned list for every modified bot.

## Verification

Read back `bots.skills` for every touched bot and verify exact skill names, expected counts, and that untouched bots were not modified.
