# pstack-maus

This repository contains two Markdown templates for [OpenMausBot v0.1.198](https://github.com/milind-soni/OpenMausBot/tree/v0.1.198). Use either template on its own. Neither needs a connector, build step, or plugin runtime.

| Template | What it adds |
|---|---|
| [pstack Department](pstack-department/README.md) | A Chief and a specialist with 10 skills and 10 playbooks to assign work, review results, and correct recurring problems. |
| [Maus Architect](maus-architect/README.md) | A standalone adviser that designs bots and Departments and reviews concepts for shared memory. |

## Import a template

1. Check out the repository at a specific commit.
2. In OpenMausBot Desktop, select **+ → Import…**. Select the template folder, not the repository root or an individual skill.
3. Check the preview and select **Add**. Each import creates a separate copy, even if the release label changes.
4. Review imported skills before enabling them. Imported routines start paused.

## Existing pstack-maus installs

If your workflow still depends on the former build tools or plugins for other runtimes, pin it to the [last legacy revision](https://github.com/hanh9898/pstack-maus/tree/830938fa4457591435123ea6b84a12626af069a6). That revision also contains their source and license notices.

Importing a template does not remove, convert, or update an existing install. Follow the relevant operator guide above to change an existing bot or Department. Reverting a Git change does not roll back an OpenMausBot install.
