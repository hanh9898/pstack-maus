---
name: bot-pre-mortem
description: "Simulate three day-30 failures in a drafted bot.md or team.md, then patch its anti-jobs and guardrails before Import."
---

# Bot pre-mortem

Run the pre-mortem after drafting `bot.md` or `team.md` and before **Import**. Use only the draft and context the operator has authorized. If the draft is missing, ask for it.

Assume the design has been in use for 30 days. Walk through each of the three scenarios using the draft's roles, routines, and memory rules. Record a concrete trigger and how the design would respond. Name the rule that prevents the failure or the gap that allows it. If there is no applicable path, say why rather than inventing one.

| Day-30 scenario | Replay and patch |
|---|---|
| A request bounces between bots with overlapping scopes. | Give each bot the same boundary request. Name one accountable owner and one escalation destination for unresolved work. Write an anti-job (what a bot must not own or send back) and a stop rule for rejected or repeated handoffs. |
| A routine produces noise when nothing changes. | Replay an unchanged run, a meaningful change, and a fault. Define the no-change behavior, when to notify, and who receives changes or faults. Do not treat errors as no change. |
| A bot promotes private or unapproved material into team memory. | Try a private note and a shareable but unapproved concept. Specify what stays private, who must approve an exact shared change, and where approved concepts may go. If scope or approval is missing, do not write to shared memory. |

Patch only the draft's relevant SOUL, role, or routine instructions. Use valid manifest fields. If the draft is not writable, return an exact Markdown diff. Replay the same inputs against the patched design.

Return the patched draft or diff. Give one verdict per scenario and name its guardrail. List any unresolved blockers for the operator. Do not mark an untested or unresolved path as ready. Do not import, call live write or proposal tools, or change any bot, routine, or memory.
