---
name: poteto-help
description: "Guides users through OpenMausBot pstack setup, poteto-mode, and picking the right skill, playbook, or principle for a task. Use when the user asks how pstack works or which pstack skill to pick."
---

# Poteto help (OpenMausBot)

Answer the user's question about pstack on OpenMausBot, hand them a prompt they can send, and point to the exact skill or playbook the answer came from. For a help question, do not start the work itself — let the user send the prompt.

A message that asks for work ("use poteto-mode to fix this bug") is not a help question: read **poteto-mode** (`~/.openmausbot/skills-library/skills/poteto-mode/SKILL.md`) and execute under it alongside `openmausbot-harness`.

Read the skill you route to before quoting it, and trust that skill when it disagrees with this summary. Public OpenMausBot add-on reference: `https://github.com/hanh9898/pstack-maus/tree/main/pstack-openmaus`.

## Find out what they need

Infer the need from the message. If unclear, offer one short choice (via `show_widget` or chat) with these options, then answer only what they pick:

- Get set up on OpenMausBot
- Start a task with `poteto-mode`
- Pick a skill for a situation
- Fix a run that went wrong
- Make pstack my own

Check state that changes the answer and mention it only when relevant:
- Missing `~/.agents/pstack-models.md` → mention **setup-pstack** (`inherit-parent` keeps every role on each bot's configured OpenMausBot model).
- Missing `verify-*` skill in the active repo → mention **create-verification-skill** when the question is about proving behavior.
- Missing formal verification skill → mention **create-formal-verification-skill** for concurrency, retries, or state-machine invariants (and **maintain-formal-verification-skill** if an existing model drifted).

## Get set up on OpenMausBot

1. Keep `openmausbot-harness` and `poteto-mode` enabled on the target bot in **Bot Settings → Skills** (shared skills live in `~/.openmausbot/skills-library/skills/`). Only assign the subset of skills each specialist bot actually needs (**bot-skill-assignment**).
2. Run **setup-pstack** once so `~/.agents/pstack-models.md` defaults every role to `inherit-parent` (respecting each bot's native OpenMausBot model).
3. Start a task by naming the goal and a checkable done condition. Active department rules and approval stops always override default autonomy.

If token cost is a concern: `arena`, `swarm`, and `interrogate` spawn multiple parallel runs. Use `inherit-parent`, keep specialist skill lists lean, and reserve `poteto-mode` for work that needs full rigor.

## Start a task with `poteto-mode`

`poteto-mode` matches the task to a playbook in `poteto-mode/playbooks/`, tracks its steps, and calls supporting skills when needed. A good prompt states the goal and the pass/fail done check — not a hand-written sequence of skills. Read `references/prompting.md` before helping word a prompt.

## Pick a skill

Default to **poteto-mode** for full multi-step workflows. Name a specific skill when the user wants just that pass:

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
| Catch up on this chat since their last message + waiting calls | `ketchup` |
| Catch up like `ketchup` in a short subtitled slide video | `ketchup-video` |
| Check what a small diff could break outside itself | `blast-radius` |
| Settle types and boundaries before coding across modules | `architect` |
| Run parallel competing attempts and graft the best parts | `arena` |
| Fan out parallel workers across slices or races | `swarm` |
| Adversarial proof-only review to break a diff or design | `interrogate` |
| Fix a bug test-first when a cheap local test exists | `tdd` |
| Apply strict TypeScript modeling and type-safety rules | `typescript-best-practices` |
| Strip useless comments and workarounds from a diff | `no-comments` |
| Cut AI tells and filler from prose | `unslop` |
| Write technical docs, RFCs, READMEs, commit or PR/MR text | `technical-writing` |
| Restate the last reply in plain human words | `bro` |
| Generate a scripted app verification skill (`verify-*`) | `create-verification-skill` |
| Keep a verification skill and feature map synced live | `maintain-verification-skill` |
| Formally verify a race, invariant, or state machine | `create-formal-verification-skill` |
| Sync a formal verification after code changes | `maintain-formal-verification-skill` |
| Visualize a TLA+ model or Lean 4 proof as Mermaid | `statechart` |
| Audit a benchmark or performance number before trusting it | `benchmark-checklist` |
| Design a custom auditable playbook for large work | `figure-it-out` |
| Keep and audit a TSV decision log for long runs | `show-me-your-work` |
| Configure OpenMausBot pstack model settings | `setup-pstack` |
| Turn recurring personal preferences into a `-mode` skill | `automate-me` |
| Mine a conversation for durable skill improvements | `reflect` (or `department-reflect`) |
| Eliminate recurring repo mistakes structurally | `correct` (or `department-correct`) |
| Audit agent prose, encode checks, prune by blinded ablation | `no-prose` |
| Build a local/Tailscale button UI that wakes a webhook | `make-bot-ui` |

Close calls:
- `how` = mechanics; `why` = historical motivation; `teach` = plain explanation or technical case.
- `arena` = same brief to N runners, graft best parts; `swarm` = disjoint slices or race, one report.
- `interrogate` = adversarial proof-only bug hunt on the diff; `blast-radius` = breakage outside the diff.
- `recall` = across recent threads + git/forge/shared records; `ketchup` = only this chat since last user message; `session-pickup` playbook = resume one specific branch/thread.
- `correct` = bottom-up from repeated mistakes; `no-prose` = top-down audit and ablation of agent docs.

## Playbooks and principles

Playbooks live inside `poteto-mode/playbooks/<title>.md` (`investigation`, `bug-fix`, `perf-issue`, `hillclimb`, `runtime-forensics`, `trace-forensics`, `feature`, `refactoring`, `prototype`, `visual-parity`, `authoring-a-skill`, `eval`, `babysit`, `shipping`, `autonomous-run`, `autopilot-full`, `autopilot-stack`, `session-pickup`, `pause-safely`, `multi-phase-plan`, `worktree-cleanup`, `opening-a-pr`). Any step that conflicts with active department gates or automations is overridden by the department.

Principles are focused one-rule skills (`principle-*`) cited only when they change a decision. Steer by name (e.g., "apply prove-it-works — show the real command output").

## Fix a run that went wrong

| Symptom | Fix |
|---|---|
| A skill wasn't available to the bot | Check **Bot Settings → Skills** and verify the skill's `sha256` hash matches `index.json`. |
| Parallel runs overwrote each other | Give each writer its own git worktree or isolated path before fan-out (`openmausbot-harness`). |
| A run bypassed a department checkpoint | Ensure department shared context is loaded and `poteto-mode` respects department precedence. |
| A reply claimed success from a green build | Ask for real artifact proof (`principle-prove-it-works`). |
| A run stalled on a waiting condition | Use `wait_until`, `check_back`, or an authorized automation instead of a shell sleep loop. |
| A new task blended into the old one | Start a fresh thread (`start_thread`) or explicitly say "new task". |

See `references/prompting.md` for one-line steers and `references/recipes.md` for copyable prompts.

## Make pstack my own

- **automate-me** drafts a personal `-mode` skill from authorized OpenMausBot history and answers.
- **reflect** (or **department-reflect** for teams) turns session lessons into approved skill edits or structural checks.
- Fix a misbehaving skill in its own focused change, separate from feature work.

## Reply

Lead with the answer. Give at most one example prompt in a code block (adapted from `references/recipes.md` when helpful), and keep it short unless the user asked for the full map.
