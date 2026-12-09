---
name: poteto-help
description: "Guides users through OpenMausBot pstack setup, poteto-mode, and picking the right single-bot or Department skill, playbook, or principle for a task. Use when the user asks how pstack works or which skill/playbook to pick."
---

# Poteto help (OpenMausBot)

Answer the user's question about `pstack` and Department workflows on OpenMausBot, hand them one copyable prompt, and point to the exact skill or playbook the answer came from. For a help question, do not start the task itself — let the user send the prompt.

A message asking for work ("use poteto-mode to fix this bug") is not a help question: read **poteto-mode** (`~/.openmausbot/skills-library/skills/poteto-mode/SKILL.md`) and execute alongside `openmausbot-harness`.

Read the skill you route to before quoting it, and trust it if it disagrees with this summary. Public OpenMausBot reference: `https://github.com/hanh9898/pstack-maus/tree/main/pstack-openmaus`.

## Find out what they need

Infer the need from the message. If unclear, offer one short choice (via `show_widget` or chat), then answer only what they pick:

- Get set up on OpenMausBot (single bot or Department)
- Start a task with `poteto-mode`
- Pick a single-bot skill or a Department skill/playbook
- Fix a run or teammate handoff that went wrong
- Make pstack my own / sync with upstream pstack

Check state that changes the answer and mention it only when relevant:
- Missing `~/.agents/pstack-models.md` → mention **setup-pstack** (`inherit-parent` respects each bot's configured OpenMausBot model).
- Missing `verify-*` skill in the active repo → mention **create-verification-skill** when proving behavior.
- Missing formal verification skill → mention **create-formal-verification-skill** for concurrency/retries/invariants (or **maintain-formal-verification-skill** if drifted).

## Get set up on OpenMausBot

1. Enable `openmausbot-harness` and only the skills each bot's role actually needs in **Bot Settings → Skills** (`bot-skill-assignment`, shared skills live in `~/.openmausbot/skills-library/skills/`).
2. Run **setup-pstack** once so `~/.agents/pstack-models.md` defaults every role to `inherit-parent`.
3. For a multi-bot Department, add the relevant `department-*` skills per role and use the standalone Department playbooks in `pstack-openmaus/playbooks/`. Active Department checkpoints always override default autonomy.

To keep token cost low: keep specialist skill lists lean (avoid enabling the full 60-skill catalog on every bot), use `inherit-parent`, and reserve `arena`/`swarm`/`interrogate` for decisions that warrant parallel runs.

## Pick a single-bot skill

Default to **poteto-mode** (+ `openmausbot-harness`) for full multi-step workflows. Name a specific skill for one focused pass:

| The user wants to | Skill |
|---|---|
| Run any non-trivial engineering task with rigor | `poteto-mode` (+ `openmausbot-harness`) |
| Confirm the bot understood a messy ask before starting | `in-your-own-words` |
| Deepen a prompt before sending it (without running it) | `sharpen` |
| Learn expert terminology and reframe a problem | `reframe` |
| Understand how code works or where new code belongs | `how` |
| Learn why code is shaped a certain way from git history | `why` |
| Get a plain walkthrough or case for a technical choice | `teach` |
| Reconstruct recent work across threads and git/forge state | `recall` |
| Catch up on this single chat since their last message + waiting calls | `ketchup` *(whole Department → `department-ketchup`)* |
| Catch up like `ketchup` in a short subtitled slide video | `ketchup-video` |
| Check what a small diff could break outside itself | `blast-radius` |
| Settle types and boundaries before coding across modules | `architect` |
| Run parallel competing attempts and graft the best parts | `arena` *(multi-bot → `department-arena`)* |
| Fan out parallel workers across slices or races | `swarm` |
| Adversarial proof-only review to break a diff or design | `interrogate` *(cross-bot QA → `department-independent-review`)* |
| Fix a bug test-first when a cheap local test exists | `tdd` |
| Apply strict TypeScript modeling and type-safety rules | `typescript-best-practices` |
| Strip useless comments and workarounds from a diff | `no-comments` |
| Cut AI tells and filler from prose | `unslop` |
| Write technical docs, RFCs, READMEs, commit or PR/MR text | `technical-writing` |
| Restate the last reply in plain human words | `bro` |
| Generate or maintain a scripted app verification skill (`verify-*`) | `create-verification-skill` / `maintain-verification-skill` |
| Formally verify a race, invariant, or state machine | `create-formal-verification-skill` / `maintain-formal-verification-skill` |
| Visualize a TLA+ model or Lean 4 proof as Mermaid | `statechart` |
| Audit a benchmark or performance number before trusting it | `benchmark-checklist` |
| Design a custom auditable playbook for large work | `figure-it-out` |
| Keep and audit a TSV decision log for long runs | `show-me-your-work` |
| Configure OpenMausBot pstack model settings | `setup-pstack` |
| Turn recurring personal preferences into a `-mode` skill | `automate-me` |
| Mine a conversation for durable skill improvements | `reflect` *(Department → `department-reflect`)* |
| Eliminate recurring repo mistakes structurally | `correct` *(Department → `department-correct`)* |
| Audit agent prose, encode checks, prune by blinded ablation | `no-prose` |
| Build a local/Tailscale button UI that wakes a webhook | `make-bot-ui` |

## Pick a Department skill (14) & playbook (13)

When work spans multiple bots in an OpenMausBot Department, use these native multi-bot skills and playbooks (`pstack-openmaus/playbooks/`):

| Department goal | Skill(s) | Playbook |
|---|---|---|
| Check reach, read scope & write authority across boundaries | `department-scope` | `cross-department-request.md` |
| Hand off or split room tasks with 1 owner & receipt | `department-handoff` | `department-room-delivery.md` |
| Deliver work end-to-end with approvals & independent read-only QA | `department-independent-review`, `department-approval-packet`, `department-state-contract` | `department-gated-delivery.md` |
| Keep work-item state compact & hand side threads back to Chief | `department-state-contract` | `department-multi-thread-handover.md` |
| Apply an approved rule/skill change without stale drift across 5 surfaces | `department-drift-guard`, `department-knowledge-routing`, `department-correct` | `department-policy-change.md` |
| Stand up a new Department or run a periodic audit | `department-drift-guard`, `department-routine-gate` | `department-onboarding-and-audit.md` |
| Triage stalled/failed teammate runs (retry cap ≤2) | `department-incident-triage` | `department-incident-recovery.md` |
| Isolate worktrees, ports, containers & RAM across concurrent bots | `department-shared-resources` | `department-parallel-sandbox-run.md` |
| Catch the operator up across the entire Department (waiting calls first) | `department-ketchup` | `department-executive-ketchup.md` |
| Run multi-bot competing design bakeoffs with blind cross-judge | `department-arena` | `department-design-bakeoff.md` |
| Review, dry-run, and safely activate a routine | `department-routine-gate` | `routine-rollout.md` |
| Turn single-session or shared-work lessons into creative proposals | `department-reflect`, `department-knowledge-routing` | `reflect-to-creative-upgrade.md`, `department-reflect-to-creative-upgrade.md` |

## Close calls

- `ketchup` = this single chat since last user message; `department-ketchup` = whole Department across active bots/items; `recall` = historical threads + git/forge; `session-pickup` = resume one specific branch/thread.
- `arena` = competing candidates in one run; `department-arena` = competing Department bots/models synthesized by Chief; `swarm` = disjoint slices or race into one report.
- `interrogate` = adversarial proof-only bug hunt on one diff; `department-independent-review` = formal author-vs-QA separation on pinned versions with rework caps; `blast-radius` = breakage outside the diff.
- `reflect` / `correct` = single session or repo; `department-reflect` / `department-correct` = cross-bot reach, ownership, handoff, or routine failures.
- `how` = mechanics; `why` = historical motivation; `teach` = plain walkthrough or case.

## Playbooks and principles

- **Single-bot playbooks** live inside `poteto-mode/playbooks/<title>.md` (22 playbooks from `investigation` to `opening-a-pr`).
- **Department playbooks** live inside `pstack-openmaus/playbooks/<title>.md` (13 playbooks listed above).
- **Principles** are 24 focused leaf skills (`principle-*`), cited only when they change a choice.

## Fix a run that went wrong

| Symptom | Fix |
|---|---|
| A skill wasn't loaded by a bot | Check **Bot Settings → Skills** (`bot-skill-assignment`) and verify `sha256` parity in `index.json`. |
| Parallel bots overwrote files or crashed RAM/ports | Isolate worktrees, port blocks, and container names (`department-shared-resources` / `department-parallel-sandbox-run.md`). |
| A teammate stalled or failed | Run `department-incident-triage` (`department-incident-recovery.md`): max 2 retries for transient stalls, fix brief for scope bugs, escalate human-only blockers immediately. |
| Rules contradict across bots or routines | Run `department-drift-guard` (`department-policy-change.md`) across all 5 Department surfaces. |
| A reply claimed success from a green build | Require real artifact proof (`principle-prove-it-works` / `department-independent-review`). |
| A run stalled on a wait | Use `wait_until`, `check_back`, or an authorized automation (`department-routine-gate`) instead of a shell poll loop. |

See `references/prompting.md` for one-line steers and `references/recipes.md` for copyable prompts.

## Reply

Lead with the answer. Give at most one example prompt in a code block (adapted from `references/recipes.md` when helpful), and keep it short unless the user asked for the full map.
