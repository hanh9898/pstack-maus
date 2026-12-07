# setup-pstack: bot setup

This runtime imports pstack as skills only. It installs no plugin hook and no sheet reader, and the bot profile (`SOUL.md`) reads no `@` include. This note covers how the skills arrive and the three things that replace a plugin: where the model sheet lives, the profile line that routes tasks, and which skills to turn off.

## Import each skill on its own

Import each folder under the bundle's `skills/` directory separately, from a local folder or from its own GitHub folder link. Compare the bot's skill list with the bundle's `manifest.json`. On OpenMausBot v0.1.198 (see the [platform mapping](../poteto-mode/references/maus-tools.md)), the local folder importer accepts nested supporting files and reports skipped files. pstack still ships flat references and separate scripts. Review imported skills, then enable the intended ones; keep disabled dependencies installed.

## The model sheet

- Each bot has one sheet: `pstack-models.md` in the bot's own folder, `workspaces/<bot>/` inside the app's data folder. That folder also holds the bot's `MEMORY.md`, `memory/`, and `skills/`. This skill is at `workspaces/<bot>/skills/setup-pstack/`, so the sheet is two folders above this skill's folder.
- There is no project sheet and no user sheet to choose between. A sheet committed in a repository is not read.
- Nothing loads the sheet into a session. A skill that needs a role's model reads the sheet itself, as the platform mapping's Model names section says. With no sheet, or no line for a role, the skill uses the default in its own Models section.

## The profile line

A bot's standing instructions are its profile. Add this line to the bot's profile:

```text
For any task that is not small, use poteto-mode.
```

Add it yourself with the profile tool (`propose_profile`): the change applies at once and the person sees it with an Undo. Skip it when the profile already has the line. The person can also add it in the bot's settings.

## Skills to turn off

Each enabled skill's description is in the bot's prompt on every turn. The principle skills are references that poteto-mode and other skills open by path. A skill that is turned off stays on disk and can still be read by path, so turning one off removes only its description from the prompt.

Suggest that the person turns off these 20 skills in the bot's skill settings:

- `principle-boundary-discipline`
- `principle-build-the-lever`
- `principle-encode-lessons-in-structure`
- `principle-exhaust-the-design-space`
- `principle-experience-first`
- `principle-foundational-thinking`
- `principle-guard-the-context-window`
- `principle-laziness-protocol`
- `principle-make-operations-idempotent`
- `principle-migrate-callers-then-delete-legacy-apis`
- `principle-minimize-reader-load`
- `principle-model-the-domain`
- `principle-never-block-on-the-human`
- `principle-outcome-oriented-execution`
- `principle-redesign-from-first-principles`
- `principle-separate-before-serializing-shared-state`
- `principle-sequence-verifiable-units`
- `principle-subtract-before-you-add`
- `principle-test-behavior-not-implementation`
- `principle-type-system-discipline`

Keep these four principle skills on, so their descriptions can still trigger them: `principle-prove-it-works`, `principle-fix-root-causes`, `principle-explain-the-number`, and `principle-attack-the-premise`.

## Scripts

pstack keeps its scripts outside the imported skill folders. After the import, copy them into `workspaces/<bot>/pstack-scripts/` as [`maus-scripts.md`](maus-scripts.md) says, and again after each pstack update. Until then a step that runs a script, such as Worktree cleanup's inventory, cannot run.
