# Install pstack on an OpenMausBot bot

OpenMausBot imports pstack as skills only. It runs no plugin hook, and the bot profile (`SOUL.md`) reads no `@` include. So three things that the Claude Code plugin does by itself are manual here: routing tasks to poteto-mode, loading the model sheet, and keeping the prompt small.

The importer keeps only `SKILL.md` and at most 8 flat `references/*.md` files of 32 KB or less per skill, and drops other files without a warning. `dist/maus/` is built to that shape.

## 1. Build the package

From the repository root:

```sh
bun install
bun tools/maus-package.mjs
bun tools/maus-scan.mjs --dist dist/maus
```

`maus-package` writes `dist/maus/` and fails if a file does not fit the importer's shape. `maus-scan` exits 1 while a line still assumes Claude Code behavior that OpenMausBot does not have.

## 2. Publish and import

1. Push `dist/maus/` to a GitHub repository. The importer downloads without signing in, so a private repository returns 404. Get the owner's consent before you push.
2. In the bot's skill settings, import each folder under `skills/` from that repository. Each folder is one skill.

The bot keeps its skills in its own folder, `workspaces/<bot>/skills/`, inside the OpenMausBot data folder.

Skill import does not copy scripts. How pstack's scripts reach the bot, in `workspaces/<bot>/pstack-scripts/`, is covered by setup-pstack's `maus-scripts.md` reference, in a separate change.

## 3. Add the routing line to the bot profile

The profile holds the bot's standing instructions. `/setup-pstack` adds this line to the bot's profile itself, and you see the change with an Undo. You can also add it by hand in the bot's settings:

```text
For any task that is not small, use poteto-mode.
```

Vietnamese wording for a bot that works in Vietnamese: `Với việc không nhỏ, dùng poteto-mode.`

## 4. Turn off 20 principle skills

Each enabled skill's description is in the bot's prompt on every turn. A turned-off skill stays on disk and can still be read by path (checked on a test bot), so poteto-mode and other skills still open the principles they link to.

In the bot's skill settings, turn off the 20 skills listed under "Skills to turn off" in [setup-pstack's bot setup notes](../plugins/pstack/skills/setup-pstack/maus.md). Keep these four principle skills on:

- `principle-prove-it-works`
- `principle-fix-root-causes`
- `principle-explain-the-number`
- `principle-attack-the-premise`

Check the result:

```sh
bun tools/maus-desc-chars.mjs --dist dist/maus
```

The script reads the turn-off list from the packaged note and prints the description characters for all skills, the turned-off skills, and the skills left on. The baseline, measured on a bot with the upstream pstack skills imported, is 67 enabled skills and 13 530 description characters. The skills left on must stay below it.

## 5. Choose models (optional)

Ask the bot for `/setup-pstack`. It writes the model sheet to `workspaces/<bot>/pstack-models.md`, the bot's own folder. Nothing loads the sheet automatically: each skill that needs a role's model reads it. With no sheet, each skill uses the defaults in its Models section.

## 6. Check routing

Start a new chat with the bot and give it a task that is not small. The bot should load poteto-mode before it starts. To load it directly, send `/poteto-mode`.
