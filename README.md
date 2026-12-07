# pstack-maus

Two independent, Markdown-only templates for [OpenMausBot v0.1.198](https://github.com/milind-soni/OpenMausBot/tree/v0.1.198). Neither requires the other, a connector, a build, or a plugin runtime.

| Template | What it adds |
|---|---|
| [pstack Department](pstack-department/README.md) | A Chief and a specialist with 10 skills and 10 playbooks for scoped multi-bot work. |
| [Maus Architect](maus-architect/README.md) | A standalone adviser, adapted from dr-eggbot, that designs one bot or a Department and reviews durable memory concepts. |

On Desktop, check out a pinned repository commit. Use **+ → Import…** and select the chosen template folder (not the repository root or an individual skill). Review the preview, then **Add**. Both are new installs: repeating Add creates a separate copy, even when the release label changes. Review imported skills before enabling them. Any routines arrive paused.

## Existing pstack-maus installs

The former source, build tooling, plugins for other runtimes and their license notices are available at the [last legacy revision](https://github.com/hanh9898/pstack-maus/tree/830938fa4457591435123ea6b84a12626af069a6). Pin any caller still dependent on those tools to that revision instead of this tree. The new products do not remove, convert or update anything already installed in OpenMausBot; follow the product's operator guide for an existing target. Reverting a Git change does not roll back an OpenMausBot install.
