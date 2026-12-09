---
name: department-ketchup
description: "Deliver one read-only, decision-first Department-wide catch-up aggregating active work items, open PRs/MRs, teammate incidents, and every call waiting on the user, verified from live sources."
---

# Department ketchup

Department-wide counterpart to `ketchup`: catch the operator up across all active bots and workstreams in one scannable reply so they can make every pending call without opening five threads. Pair with `department-scope`, `department-state-contract`, and `ketchup`.

## Gather (strictly read-only)

Do not edit files, trigger runs, or send external messages during a catch-up:
1. Check authorized live sources directly: active work-item state files, open PRs/MRs (`gh` / `glab`), active threads (`list_threads`), teammate availability (`list_bots`), recent incidents, and visible automations (`trigger_info`).
2. Verify numbers and statuses at their real source — never copy stale counts from an earlier bot summary. State explicitly any source you could not read (`not authorized` or `unavailable`).
3. Never pull private chat transcripts or credentials from another bot's workspace into the summary.

## Write the reply

1. **Two decision lines first:**
   - Line 1: verified live snapshot (count of active items, items awaiting human decision, any blocked/incident items, with timestamp).
   - Line 2: immediate next action, or `NO CHANGE` if nothing waits on the user.
2. **Waiting on you (calls first):** list every human decision pending across the entire Department (scope approvals, design picks, publish/merge gates, sign-ins/credentials). Group shared calls, riskiest first, with enough plain-language evidence, impact, risk, and a clear recommendation to decide from this reply alone.
3. **Active workstreams (compact):** one plain spoken line per active item (owner, real state, blocker if any). Keep it short; omit noise that changed nothing for the user.
4. **Incidents & background health:** at most 3 lines for real faults, stalled bots, or resource leaks; skip if clean.

Apply `unslop` and plain `bro` voice — short sentences, meaningful names instead of opaque codes.
