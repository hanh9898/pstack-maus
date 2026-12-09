---
name: recall
description: "Reconstruct recent working context from OpenMausBot chat history, memory, live git/forge state, and shared records (issues, docs, incidents), then return a tight current-state brief. Use for 'recall my work on X', 'catch me up', 'what have I been working on', or 'where did I leave off'."
---

# Recall (OpenMausBot)

**Before starting or resuming work, rebuild the user's recent working context and hand back a tight capsule of where things stand now and what to do next.**

Keep it tight and on-topic. Read only what the in-scope threads and records need, then stop.

## Two records

Your context lives in two places:
1. **Your authorized OpenMausBot history:** recent conversations, thread notes, and memory files accessed via scoped `session_search` (and `list_threads` for active threads). Never read external IDE transcript directories or another bot's private workspace.
2. **The shared record:** everything around the same work under other names — source control (`git`), PRs/MRs (`gh` or `glab`), issue trackers, team memory (`session_search` with `scope: "team"`), connected workspace apps (Chat, Mail, Docs, Drive), and error/CI logs. A feature with a long bug tail keeps most of its story there; never reconstruct it from chat history alone.

## Steps

1. **Classify, then route.** Resuming one specific thread or branch is `poteto-mode`'s `playbooks/session-pickup.md`. Capturing habits into a `-mode` skill is **automate-me**. Catching up on only this single chat since the user's last message is **ketchup**. If the user already provided a full state capsule (paths, branch, change), use it and skip mining.
2. **Lock the scope before searching.** Pin the time window (default: last 7 days), the topic if named, and the authorized project/workspace. State the scope back. Never silently turn "all" into "recent N".
3. **Mine OpenMausBot history.** Query `session_search` with focused topic keywords and time bounds (`since: "7d"`, etc.). For matching threads, read only the relevant messages/notes and extract: topic, goal, decisions, open items, corrections, and concrete artifacts (PRs/MRs, tickets, branches), citing thread/message references. Skip obvious noise (evals, healthchecks).
4. **Sweep the shared record** whenever the topic names a feature, file, subsystem, ticket, or bug (skip only for pure personal activity recall with no named target). Check live git/forge state and connected sources in parallel (or via `openmausbot-harness` if a teammate owns a source). Null results are findings. If a connected source is unavailable or requires sign-in, skip it and state what was not checked.
5. **Verify against live state.** Cross-check every surfaced PR/MR, branch, and ticket against real `git` and the active forge CLI (`gh` for GitHub, `glab` for GitLab, or `origin pr`). Live state beats stale chat summaries.
6. **Write the brief to the contract below.** Group by thread/workstream and stay strictly on topic.

## Output contract

Lead with the capsule, then thread status, then recurring problems, then the single next move. Cut deeper detail before cutting threads.

- **Capsule:** at most 5 bullets — what this work is and where it stands overall.
- **Threads:** one line each, prefixed with exactly one status tag: `[merged #N]`, `[open PR/MR #N]`, `[in flight <branch>]`, `[verified, uncommitted]`, `[reverted #N]`, or `[planned, not started]`.
- **Problems:** at most 5 recurring issues, including user-reported symptoms and reverted fixes so the next attempt starts where the last failed.
- **Next move:** one concrete highest-value next action.

Run the brief through **unslop**, cite findings by their real source (thread title/date, PR/MR #, ticket ID, doc link), and never leak private context into shared/public output.
