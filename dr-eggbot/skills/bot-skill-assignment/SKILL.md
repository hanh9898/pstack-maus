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

1. **Read current state.** Inspect each bot's current assigned skills via native bot/skill settings (`skills_list` for self; live configuration read-only check for teammates) and use authorized library metadata to verify every target skill exists, is `approved`, and matches its `sha256`. Mark unavailable metadata unknown.
2. **Map role to skills.** From each bot's profile (`SOUL.md`) and Department split, list only the skills that role genuinely invokes. Separate generic multi-project skills from project-prefixed skills (`<project>-*`) so generic advisers do not accumulate single-project rules. Keep each bot's `SOUL.md` `## Skill` section aligned with its assigned list.
   - Before trimming, check whether a routine, role rule or handoff still requires that skill. If trigger wording overlaps, use `prompt-audit` P2 on the descriptions. If effective access differs from the assignment, use `harness-audit` H1 on the visible grant. Use embedded checks only for unresolved cases. Retain disputed dependencies pending owner review. In an audit-only request, return the proposed toggle list and stop before steps 3–6, including notifications.

3. **Enforce default-off for new skills.** When adding a new skill to `~/.openmausbot/skills-library/`, keep it unassigned by default (disabled for all bots). Assign it only to the specific bot(s) the operator explicitly names.
4. **Apply through native controls only (after approval).** Toggle teammate skills atomically with `skill_manage` (`action: "teammates"`, `changes: [{bot_id, skill_name, on}]`) or your own skills with `skill_manage` (`enable` / `disable`), or Bot Settings → Skills. **Never edit `~/.openmausbot/bots.json` directly on disk** while OpenMausBot Desktop is running: the app holds live tasks, notifications, and cursors in memory and flushes `bots.json` periodically, so disk writes risk data loss or silent overwrite.
5. **Handle permission or session refusals cleanly.** If the native bot-configuration channel returns `unauthorized` (for example after switching models mid-thread), do not work around it by editing `bots.json`. Stop, report the exact refusal plainly, and provide the concise toggle list for a fresh thread or the Department Chief to apply.
6. **Notify the Chief.** Inform the Department Chief (silent handover or `coordinate_bots`) after teammate assignments change so a running Chief does not overwrite the updated list.

## Pitfalls

- Never assign the entire library to every specialist: large skill catalogs bloat initial context and blur triggering.
- On hosts with Chief controls for approved library skills, the person's explicit assignment or opt-out takes precedence over the Chief's toggle. Use the effective assignment on the target bot as proof, not just the toggle response.
- Changing a bot's assigned library list does not remove workspace-local or machine-installed skills — report that distinction accurately.
- Never claim an update succeeded without reading back the live assigned list for every modified bot.

## Verification

Read back live assigned skills for every touched bot and confirm exact skill names, expected counts, `SOUL.md` alignment, and that untouched bots were not modified.
