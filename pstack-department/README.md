# pstack Department

pstack Department adapts pstack's workflows for a Chief and a specialist in OpenMausBot v0.1.198. You do not need to install the upstream skills.

## Add a new Department

1. In OpenMausBot Desktop, select **+ → Import…** and choose this folder, which contains [team.md](team.md). Check that the preview shows a Department with a Chief and a specialist, with no connectors or routines.
2. Select **Add** to create a separate Department. Confirm that the import did not skip any files.
3. In each bot's **Skills** list, review and enable the skills you want to use. The Chief has all Department skills. The specialist has scope, handoff, review, and Guard the Context Window.
4. Start with a permitted read-only handoff between the bots. Check the assignment result.

## Choose a playbook

Ask the Chief in plain language or use the exact playbook key. OpenMausBot can pass an inline playbook to the Chief even when skills are disabled. This does not grant permission to use a skill. The Chief uses the router only when it is enabled. The router stops if it cannot verify that a required skill is enabled. Host permissions still govern requests, reads, and writes.

| Work | Key |
|---|---|
| Check the install | `dept-setup` |
| Choose the owner | `dept-intake` |
| Transfer or resume one job | `dept-handoff` |
| Split independent work | `dept-room-split` |
| Request an independent review | `dept-review` |
| Find repeated problems | `dept-reflect` |
| Fix an approved root cause | `dept-correct` |
| Make a scoped request across Departments | `dept-cross-team` |
| Prepare a routine before enabling | `dept-routine-rollout` |
| Update parts of an existing install | `dept-upgrade` |

See the [skill and workflow index](skills/department-mode/SKILL.md) for each playbook's instructions. Use the Board only where the host offers it. Otherwise, keep status updates in one existing thread.

For each handoff between bots, send only the minimum authorized artifact and at most five lines that explain what changed, what decision is needed, and any blocker. See [Guard the Context Window](skills/principle-guard-the-context-window/SKILL.md).

When editing this package, keep full playbooks in declared [reference files](skills/department-mode/references/), not inline in a manifest or `SKILL.md`.

## Update or roll back an existing Department

Do not use **Add** to update an existing Department.

1. Ask the owner for the Department ID and target bot IDs. Compare the installed release, owner roles, SOUL, playbooks, enabled skills, and local edits with a pinned source commit.
2. Save an authorized copy of the current state or a workspace backup. Agree on exactly what to change and how to undo it.
3. Change only what the host supports in place. Importing a skill with the same name does not update it on that bot. Do not delete the skill to bypass that restriction. If the host cannot replace an inline playbook or change another part in place, leave it alone or agree on a separate migration to a new identity.
4. Check the affected IDs and settings, then run a task that uses the changed parts. To roll back, restore the agreed copy or use native **Undo** when available. Do not delete chats, memory, or the original Department.

## Source

Adapted from [backnotprop/pstack](https://github.com/backnotprop/pstack/tree/f9979ee91521d0aaeadf7354f0b15c08f8a231fe) and [the preceding pstack-maus port](https://github.com/hanh9898/pstack-maus/tree/830938fa4457591435123ea6b84a12626af069a6). See the [MIT license](LICENSE.md).
