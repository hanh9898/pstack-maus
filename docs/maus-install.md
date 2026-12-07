# Install pstack on an OpenMausBot bot

OpenMausBot imports pstack as skills only. It runs no plugin hook, and the bot profile (`SOUL.md`) reads no `@` include. So three things that the Claude Code plugin does by itself are manual here: routing tasks to poteto-mode, loading the model sheet, and keeping the prompt small.

For a Lead or Reviewer canary, use the [role install and rollback guide](maus-role-install.md). The manual installation below remains the default and installs the full bundle.

The [OpenMausBot v0.1.198 desktop folder reader](https://github.com/milind-soni/OpenMausBot/blob/68e42e6e6138fa13affaf955be5907c447b95e39/electron/skill-folder-import.mjs) accepts supporting files, nested folders, and scripts inside a skill folder. It reports skipped files and limits each folder to 200 files, 16 MiB total, 2 MiB per file, and 8 path segments including the filename. These are local-folder limits, not a guarantee for GitHub or other import paths.

pstack keeps its existing compatibility layout: `SKILL.md` and at most eight flat `references/*.md` files per skill, each file at most 32 KiB, with scripts installed separately.

## 1. Build the package

From the repository root:

```sh
bun install
bun tools/maus-package.mjs
bun tools/maus-package.mjs --check
bun tools/maus-scan.mjs --dist dist/maus
```

`maus-package` writes `dist/maus/` and checks pstack's layout and references. `--check` reads the existing bundle without rebuilding it and fails if its inventory, checksums, or dependencies do not match. Both commands accept `--out <dir>` for a non-default bundle directory. `maus-scan` checks for remaining Claude Code assumptions.

`manifest.json` records the format, source Git HEAD (or `null` for a source archive), and the verified desktop reader version. Its `skills` entries list paths relative to each skill folder, SHA-256 hashes, desired enabled state after setup, and direct skill dependencies. The packager collects relative Markdown links, named principle IDs, the poteto-mode principle index, and declarations in [the package layout](../tools/maus/layout.json) for required skills called by name instead of linked. Dependencies must be installed even if marked disabled; prose mentions alone do not add a dependency. Verify with the packager and layout from the source revision used to build the bundle. Separate `scripts` and `assets` entries list paths relative to the bundle root. The manifest checks consistency, not authenticity; build releases from a clean checkout and get the bundle from a trusted source.

## 2. Publish and import

1. In the bot's skill settings, import each folder under `dist/maus/skills/` separately. Use the local folder picker or publish the bundle to a repository whose skill folders the app can access. Get the owner's consent before publishing.
2. Check the import report and compare the skill list with `manifest.json`. The local importer leaves skills disabled until reviewed. After review, enable the intended skills and keep the disabled dependencies installed so they remain available by path.

The bot keeps its skills in its own folder, `workspaces/<bot>/skills/`, inside the OpenMausBot data folder.

pstack's scripts are outside the imported skill folders. Copy them separately to `workspaces/<bot>/pstack-scripts/` as described in the [script setup guide](../plugins/pstack/skills/setup-pstack/maus-scripts.md).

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
