# pstack OpenMausBot add-on

OpenMausBot-native distribution of [backnotprop/pstack](https://github.com/backnotprop/pstack) (`poteto-mode`, its playbooks, principles, and skills) plus multi-bot **Department** skills and playbooks for coordinating scoped teams on OpenMausBot. It does not create bots, add rooms, or change access.

## 3-layer architecture (staying in sync with upstream pstack)

To track upstream `backnotprop/pstack` cleanly over time without merge conflicts:

1. **Upstream passthrough + mechanical transforms (~50 skills + 22 playbooks):** synced automatically from the pinned commit in [upstream-lock.json](upstream-lock.json) via `bun scripts/sync-pstack.ts` (strips `disable-model-invocation`, drops IDE-only/heavy test folders, rewrites sibling links, and adds a 1-line `openmausbot-harness` pointer where needed).
2. **Minimal file-level overrides (`overrides/`, 10 skills / 14 files):** only skills whose core runtime contract differs fundamentally from an IDE (`poteto-mode`, `poteto-help`, `setup-pstack`, `make-bot-ui`, `reflect`, `recall`, `automate-me`, `show-me-your-work`, `no-comments`, `ketchup`). Upgrading upstream automatically prints an **Override Drift Report** showing if upstream touched any of those 10 skills.
3. **OpenMausBot-only extensions (zero upstream overlap):** `openmausbot-harness`, 14 `department-*` skills, 13 standalone Department playbooks, 4 daily-pick skills, and the [principle-price-the-conflict-first](skills/principle-price-the-conflict-first/SKILL.md) principle.

Sync also applies two local paragraph adaptations without copying the upstream skills into `overrides/`: “Scout, then finish” in `principle-make-operations-idempotent` and “Silence is not proof” in `principle-test-behavior-not-implementation`. If upstream changes either paragraph, sync stops for review instead of overwriting the new wording.

```sh
# Pull latest upstream backnotprop/pstack, apply overrides, and report any override drift
bun scripts/sync-pstack.ts --ref main

# Verify skills/ matches upstream-lock.json + overrides/ and run all integrity tests
bun scripts/sync-pstack.ts --check && bun test

# Sync into local ~/.openmausbot/skills-library/ (rehashes index.json; never enables on bots)
bun scripts/install-local.ts
```

## Set up an existing bot or Department

1. Run `bun scripts/install-local.ts` (or in OpenMausBot Desktop, open **Bot Settings → Skills → Choose folder**). Assign only the skill folders each role needs from [skills/](skills/) (`bot-skill-assignment`). Keep supporting files (`playbooks/`, `references/`, `scripts/`, `worker.md`) with their skill.
2. Enable `openmausbot-harness` on bots using `poteto-mode` or multi-bot coordination. Run `setup-pstack` once so `~/.agents/pstack-models.md` uses `inherit-parent` (respecting each bot's native OpenMausBot model).
3. Tell the bot to use `poteto-mode` with `openmausbot-harness` and the named playbook from [playbooks/](playbooks/) when running a Department workflow. OpenMausBot does not auto-register standalone playbooks. Do not use **+ → Import… → Add** for the add-on folder.

Use [the harness guide](docs/harness/openmausbot.md) to choose the matching native tool. Installing a skill or opening a playbook grants no extra permissions.

## Skills

| Use | Skills |
|---|---|
| Translate pstack & route Departments | [openmausbot-harness](skills/openmausbot-harness/SKILL.md) |
| Core workflow & engineering | [poteto-mode](skills/poteto-mode/SKILL.md), [architect](skills/architect/SKILL.md), [blast-radius](skills/blast-radius/SKILL.md), [tdd](skills/tdd/SKILL.md), [no-comments](skills/no-comments/SKILL.md), [show-me-your-work](skills/show-me-your-work/SKILL.md), [figure-it-out](skills/figure-it-out/SKILL.md), [typescript-best-practices](skills/typescript-best-practices/SKILL.md) |
| Parallel runs & adversarial review | [arena](skills/arena/SKILL.md), [swarm](skills/swarm/SKILL.md), [interrogate](skills/interrogate/SKILL.md) |
| Context, memory, catch-up & prose | [recall](skills/recall/SKILL.md), [ketchup](skills/ketchup/SKILL.md), [ketchup-video](skills/ketchup-video/SKILL.md), [reflect](skills/reflect/SKILL.md), [correct](skills/correct/SKILL.md), [no-prose](skills/no-prose/SKILL.md), [unslop](skills/unslop/SKILL.md), [technical-writing](skills/technical-writing/SKILL.md), [bro](skills/bro/SKILL.md), [how](skills/how/SKILL.md), [why](skills/why/SKILL.md), [teach](skills/teach/SKILL.md), [in-your-own-words](skills/in-your-own-words/SKILL.md), [sharpen](skills/sharpen/SKILL.md), [reframe](skills/reframe/SKILL.md) |
| Verification, formal methods & setup | [create-verification-skill](skills/create-verification-skill/SKILL.md), [maintain-verification-skill](skills/maintain-verification-skill/SKILL.md), [create-formal-verification-skill](skills/create-formal-verification-skill/SKILL.md), [maintain-formal-verification-skill](skills/maintain-formal-verification-skill/SKILL.md), [statechart](skills/statechart/SKILL.md), [benchmark-checklist](skills/benchmark-checklist/SKILL.md), [setup-pstack](skills/setup-pstack/SKILL.md), [automate-me](skills/automate-me/SKILL.md), [poteto-help](skills/poteto-help/SKILL.md), [make-bot-ui](skills/make-bot-ui/SKILL.md) |
| Workspace & connected apps | [google-workspace](skills/google-workspace/SKILL.md) |
| Principles (25 leaf skills) | `principle-*` under [skills/](skills/) (including [principle-price-the-conflict-first](skills/principle-price-the-conflict-first/SKILL.md), [principle-guard-the-context-window](skills/principle-guard-the-context-window/SKILL.md), [principle-prove-it-works](skills/principle-prove-it-works/SKILL.md), [principle-explain-the-number](skills/principle-explain-the-number/SKILL.md), [principle-build-the-lever](skills/principle-build-the-lever/SKILL.md), [principle-never-block-on-the-human](skills/principle-never-block-on-the-human/SKILL.md)) |
| Department governance, state & approvals | [department-scope](skills/department-scope/SKILL.md), [department-handoff](skills/department-handoff/SKILL.md), [department-state-contract](skills/department-state-contract/SKILL.md), [department-approval-packet](skills/department-approval-packet/SKILL.md), [department-independent-review](skills/department-independent-review/SKILL.md), [department-drift-guard](skills/department-drift-guard/SKILL.md) |
| Department operations, learning & multi-bot runs | [department-incident-triage](skills/department-incident-triage/SKILL.md), [department-shared-resources](skills/department-shared-resources/SKILL.md), [department-ketchup](skills/department-ketchup/SKILL.md), [department-arena](skills/department-arena/SKILL.md), [department-reflect](skills/department-reflect/SKILL.md), [department-knowledge-routing](skills/department-knowledge-routing/SKILL.md), [department-correct](skills/department-correct/SKILL.md), [department-routine-gate](skills/department-routine-gate/SKILL.md) |
| Draft a creative proposal | [principle-of-the-day](skills/principle-of-the-day/SKILL.md), [prompt-of-the-day](skills/prompt-of-the-day/SKILL.md), [skill-of-the-day](skills/skill-of-the-day/SKILL.md), [playbook-of-the-day](skills/playbook-of-the-day/SKILL.md) |

Ask for a daily pick without settings to see the available choices. To set the options yourself, say "skill of the day, 3 mixed for dr-eggbot, spice 3". To let the picker choose, say "playbook of the day, surprise". The pickers draw from 112 cards and load only the context each proposal needs. They do not apply changes. The add-on includes no scheduled daily-pick routines.

## Playbooks

| Workflow | When to use it |
|---|---|
| [Department gated delivery](playbooks/department-gated-delivery.md) | Run a work item end to end across a Department with human approval packets and independent read-only verification. |
| [Department policy change](playbooks/department-policy-change.md) | Apply an approved rule, role, or skill change across all five Department surfaces with drift guards. |
| [Department multi-thread handover](playbooks/department-multi-thread-handover.md) | Hand a side-thread or scheduled-wake slice cleanly back to the Chief's main conversation without collisions. |
| [Department onboarding and audit](playbooks/department-onboarding-and-audit.md) | Stand up a new Department or run a periodic full-Department configuration audit. |
| [Department incident recovery](playbooks/department-incident-recovery.md) | Triage stalled or failed teammate runs with strict retry caps, side-effect checks, and thread cleanup. |
| [Department parallel sandbox run](playbooks/department-parallel-sandbox-run.md) | Run 2+ specialist bots concurrently on one host with isolated worktrees, ports, containers, and cleanup. |
| [Department executive ketchup](playbooks/department-executive-ketchup.md) | Deliver one read-only Department-wide catch-up leading with all pending human calls. |
| [Department design bakeoff](playbooks/department-design-bakeoff.md) | Run a multi-bot competing solution bakeoff with blind independent cross-judging and Chief synthesis. |
| [Department room delivery](playbooks/department-room-delivery.md) | Split a large room task, verify outputs, and report one result. |
| [Cross-Department request](playbooks/cross-department-request.md) | Ask another Department for one authorized outcome. |
| [Routine rollout](playbooks/routine-rollout.md) | Review, dry-run, approve, and verify a new or changed routine. |
| [Reflect to creative upgrade](playbooks/reflect-to-creative-upgrade.md) | Turn upstream `reflect` findings from one session into testable drafts. |
| [Department reflect to creative upgrade](playbooks/department-reflect-to-creative-upgrade.md) | Turn verified patterns across shared work into scoped proposals. |
