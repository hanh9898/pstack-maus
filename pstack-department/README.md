# pstack Department

A native OpenMausBot v0.1.198 Department for a Chief and a specialist. This is a Department-oriented adaptation of pstack's workflows, not a copy of the upstream skill catalog and not a dependency on it.

## Add a new Department

1. On Desktop, use **+ → Import…** and select this folder, which contains [team.md](team.md). Confirm it offers a Department, a Chief and a specialist, with no connections or routines.
2. **Add** creates a separate Department. In each bot's Skills list, review the roles' skills and enable those you want to use. The Chief has the full catalog; the specialist has scope, handoff and review. Confirm no files were skipped. Start with a permitted read-only handoff between the two bots and check the assignment result.
3. Ask the Chief in plain language or mention one exact playbook key. Inline playbooks are attached to the Chief: OpenMausBot can inject their routing guidance while skills are off. These entries only send the bot to the enabled router; they are not permission controls. The router stops if any required skill is disabled, missing or unknown. Host permissions still govern requests, reads and writes.

| Work | Key |
|---|---|
| Check the install | `dept-setup` |
| Choose the owner | `dept-intake` |
| Transfer or resume one job | `dept-handoff` |
| Split independent work | `dept-room-split` |
| Ask for independent evidence | `dept-review` |
| Find repeated problems | `dept-reflect` |
| Fix an approved root cause | `dept-correct` |
| Make a scoped request across Departments | `dept-cross-team` |
| Prepare a routine before enabling | `dept-routine-rollout` |
| Update parts of an existing install | `dept-upgrade` |

The router holds the [skill and workflow index](skills/department-mode/SKILL.md). The Board is only used where the host offers it; otherwise keep status in one existing thread. The template installs no routines or connectors.

## Existing Department, update and rollback

Do not use **Add** to update an existing Department. Ask the owner for its ID and the target bot IDs. Compare the installed release, owner roles, SOUL, playbooks, enabled skills and local edits against a pinned source commit. Before acting, keep a permitted preimage or workspace backup and agree the exact change and undo path.

Change only parts supported in place by the host. A same-name skill import on the same bot is not an update; do not delete it merely to bypass that refusal. Do not promise inline playbook replacement where the host does not support it. Leave unsupported parts in place, or agree on a separate migration to a new identity. Verify the affected IDs, settings and a matching task; restore the agreed preimage or use native Undo when available. Do not delete chats, memory or the original Department.

## Source

Adapted from [backnotprop/pstack](https://github.com/backnotprop/pstack/tree/f9979ee91521d0aaeadf7354f0b15c08f8a231fe) and [the preceding pstack-maus port](https://github.com/hanh9898/pstack-maus/tree/830938fa4457591435123ea6b84a12626af069a6). Scope, ownership, Board routing, evidence, reflection/correction and automation gates here target OpenMausBot's native surfaces. See [MIT license](LICENSE.md).
