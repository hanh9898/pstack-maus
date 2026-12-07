# Creative decks

Each draw combines one pressure, one operator, one taboo and a spice level.
An operator that borrows a mechanism also draws an industry. Use the cards
to change the proposal, not just to decorate the answer.

## Stress triggers

- The bot runs unattended at 03:00.
- Only 20% of the context window remains.
- A first-time operator has not read the docs.
- Volume rises tenfold overnight.
- The handoff is stale or missing a decision.
- The user sends exactly three words.
- An external tool returns a 502 midway through the work.

## Creative operators

- Delete an entire step and preserve the safety property it served.
- Reverse two steps: try verification before planning.
- Turn a prose rule into a hard, measurable limit.
- Borrow a mechanism from another industry.
- Separate permission to read from permission to write.
- Make stale state expire instead of asking someone to clean it up.

## Industries

- Air traffic control: transfer positive control.
- Emergency triage: treat by urgency, not arrival order.
- Michelin kitchen: separate prep from service.
- Chess clock: cap each party's time independently.
- Circuit breaker: trip and recover in a defined state.
- Courtroom advocacy: argue the strongest opposing case first.

## Taboos

- Do not add a checklist.
- Do not add lines to the baseline (replace rather than append; for new drafts, compare with a plain baseline).
- Do not add a confirmation step; retain existing required approvals.
- Do not add generic reminder or warning text.
- Do not introduce another bot or role.

## Spice levels

1. Practical: ship in one focused PR; name the check that makes it safe.
2. Unconventional: invert a sequence, borrow a mechanism, or change structure.
3. Wild: break a default assumption first, then cut back to a reversible trial.

## Shelf and history

Only tweak draws discover candidate file names. The picker prefers the
current project and checks sibling skills beside a local `bot.md` or `team.md`
or in a native OpenMausBot bot workspace. It uses only the newest cached
revision of each Devin plugin on Linux.
It also checks `~/.cursor/skills`, `~/.claude/skills`, and `~/.agents/skills`
as `cursor`, `claude`, and `codex`. Missing locations are ignored.

For an unpinned new draft outside OpenMausBot, the target is the current
project. When the working directory is home, only immediate Git checkout
names under `~/repos` are eligible as new-draft labels; the picker does not
scan those checkouts or select one as a root. If there is no project, it can
use installed source names or fall back to `current-project`. OpenMausBot
workspaces and templates keep the Maus targets. `--surprise` rolls 1–3
proposals unless an explicit count is supplied (up to 5).

`--root` is optional and replaces discovery with just the authorized
directory supplied. It can be a target folder or a shelf with named
target folders. Target names with spaces are converted to lowercase
hyphenated slugs for lookup. Candidate names:

| Kind | Candidate paths inside a target |
|---|---|
| Principle | `principles/*.md`, `skills/principle-*/SKILL.md` (not the `principle-of-the-day` generator) |
| Prompt | `SOUL.md`, `bot/SOUL.md`, `prompts/*.md`, `handoffs/*.md`, `bot.md` / `team.md` (or `routines/*.md` when there is no manifest) |
| Skill | `skills/*/SKILL.md`, excluding principle skills |
| Playbook | `playbooks/*.md`, `skills/*/playbooks/*.md` |

Other target folders may provide a donor (same candidate rules). The picker
does not traverse symlinked folders or read local candidate contents. If it
runs out of candidates, mixed or surprise draws that need a primary report a
fallback to new; an explicit tweak mode fails instead. Prefer unique targets;
an explicit target always wins. Cards and file paths never repeat within a run.

Optional `--history` takes a bot-private scratch JSON path (existing parent
directory). It keeps hashes of the last 14 successful runs, never source text
or paths. Unseen cards and candidates are preferred; a small deck is reused
when necessary. Omit the flag for a stateless run.
