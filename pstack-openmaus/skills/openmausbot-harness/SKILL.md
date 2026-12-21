---
name: openmausbot-harness
description: "Translate pstack poteto-mode runtime primitives to OpenMausBot native tools (handoffs, threads, room boards, approvals, scoped search, forge CLIs) and route multi-bot Department workflows to the 14 department-* skills and 13 Department playbooks."
---

# OpenMausBot harness

Run `poteto-mode`, its playbooks, and pstack skills on OpenMausBot by translating runtime operations — never weakening safeguards or Department boundaries. Resolve skills by enabled name through `skills_list` or Bot Settings → Skills. OpenMausBot does not auto-register standalone playbooks; open the named playbook file from your authorized `pstack-openmaus` checkout.

## Single-bot & runtime translation

| In upstream pstack | OpenMausBot native equivalent |
|---|---|
| `Task` / `Agent` / `generalPurpose` / `poteto-agent` / `spawn_agent` | Check reachable peers with `list_bots` (or `list_room_targets`). Assign work via `coordinate_bots` (`thread: "new"` for parallel independent work), use `consult: true` for read-only advice, or `start_thread` / `swarm` (`burst` on older hosts) on the same bot. End the turn once an assignment is accepted; do not poll. Use `assignment_status` only for later status checks. |
| `TodoWrite` / task dependencies | In a Team Cloud room with Board enabled, check `board_list`, split with `board_add` (one owner, proof, `needs`), and settle with `board_update` (plan an explicit return to the coordinator thread for synthesis). Otherwise track phases in the active thread. |
| Isolated worktrees & host resources | OpenMausBot handoffs do not auto-create git worktrees or containers. Create separate worktrees, ports, and scratch paths first (`department-shared-resources`), or serialize edits on shared files. |
| `AskQuestion` / structured prompts | Use `show_widget` (2–6 buttons) when available, or a concise numbered choice in chat. |
| `agent-transcripts/` / IDE JSONL logs | Use only the active conversation, workspace artifacts, and scoped `session_search`. Never read external IDE transcript folders or another bot's private workspace. |
| Hardcoded model slugs (`pstack-models.mdc`) | Default all roles in `~/.agents/pstack-models.md` to `inherit-parent` so each bot uses its configured OpenMausBot model (`setup-pstack`). |
| `/loop` / `scripts/watch-pr` / `gh pr` only | Use the repo's real forge CLI (`gh` for GitHub, `glab` for GitLab, `origin pr` for Origin). For waits/monitoring, use `wait_until`, `check_back`, or an authorized automation via `trigger` (`department-routine-gate`) — never shell sleep loops. |
| `/deslop` / `control-ui` / `control-cli` | Strip AI slop directly + run `no-comments`; verify live behavior with a project `verify-*` skill, local containers/tests, or OpenMausBot's mounted browser/computer tools. |

## Department routing (multi-bot teams)

When operating inside an OpenMausBot Department, prefer these dedicated multi-bot skills and playbooks over single-bot equivalents:

| Department need | Skill(s) | Playbook (`pstack-openmaus/playbooks/`) |
|---|---|---|
| Check reach, read scope & write authority | `department-scope` | [cross-department-request.md](https://github.com/hanh9898/pstack-maus/blob/main/pstack-openmaus/playbooks/cross-department-request.md) |
| Hand off or split room tasks without duplicates | `department-handoff` | [department-room-delivery.md](https://github.com/hanh9898/pstack-maus/blob/main/pstack-openmaus/playbooks/department-room-delivery.md) |
| End-to-end gated delivery with approvals & independent QA | `department-independent-review`, `department-approval-packet`, `department-state-contract` | [department-gated-delivery.md](https://github.com/hanh9898/pstack-maus/blob/main/pstack-openmaus/playbooks/department-gated-delivery.md) |
| Multi-thread state & silent handover to Chief main thread | `department-state-contract`, `department-handoff` | [department-multi-thread-handover.md](https://github.com/hanh9898/pstack-maus/blob/main/pstack-openmaus/playbooks/department-multi-thread-handover.md) |
| Apply rule/skill change & guard 5 surfaces against drift | `department-drift-guard`, `department-knowledge-routing`, `department-correct` | [department-policy-change.md](https://github.com/hanh9898/pstack-maus/blob/main/pstack-openmaus/playbooks/department-policy-change.md) |
| Stand up a new Department or run a periodic audit | `department-drift-guard`, `department-routine-gate` | [department-onboarding-and-audit.md](https://github.com/hanh9898/pstack-maus/blob/main/pstack-openmaus/playbooks/department-onboarding-and-audit.md) |
| Recover stalled/failed teammate runs (retry cap ≤2) | `department-incident-triage`, `department-shared-resources` | [department-incident-recovery.md](https://github.com/hanh9898/pstack-maus/blob/main/pstack-openmaus/playbooks/department-incident-recovery.md) |
| Run 2+ bots concurrently on one host (worktrees/ports/Docker) | `department-shared-resources`, `department-state-contract` | [department-parallel-sandbox-run.md](https://github.com/hanh9898/pstack-maus/blob/main/pstack-openmaus/playbooks/department-parallel-sandbox-run.md) |
| Department-wide executive catch-up leading with waiting calls | `department-ketchup`, `department-approval-packet` | [department-executive-ketchup.md](https://github.com/hanh9898/pstack-maus/blob/main/pstack-openmaus/playbooks/department-executive-ketchup.md) |
| Multi-bot competing design bakeoff & blind cross-judge | `department-arena`, `department-independent-review` | [department-design-bakeoff.md](https://github.com/hanh9898/pstack-maus/blob/main/pstack-openmaus/playbooks/department-design-bakeoff.md) |
| Gate new/changed automations (single owner, dry-run) | `department-routine-gate` | [routine-rollout.md](https://github.com/hanh9898/pstack-maus/blob/main/pstack-openmaus/playbooks/routine-rollout.md) |
| Turn recurring lessons into creative proposals | `department-reflect`, `department-knowledge-routing` | [reflect-to-creative-upgrade.md](https://github.com/hanh9898/pstack-maus/blob/main/pstack-openmaus/playbooks/reflect-to-creative-upgrade.md), [department-reflect-to-creative-upgrade.md](https://github.com/hanh9898/pstack-maus/blob/main/pstack-openmaus/playbooks/department-reflect-to-creative-upgrade.md) |

If the host lacks a tool or denies an action, keep permitted work local or report the exact blocker. Never bypass a denial or assign the same work twice. See [docs/harness/openmausbot.md](https://github.com/hanh9898/pstack-maus/blob/main/pstack-openmaus/docs/harness/openmausbot.md) for full details.
