---
name: loop-audit
description: "Trace an agent loop, Department handoff, recurring routine or shared-memory feedback cycle. Use for repeated work, stalled progress, duplicate reports, missed wakes, retries, cancellation or resume after failures."
---

# Loop audit

Read the [audit contract](references/contract.md) first. Work from supplied or authorized evidence. Keep the existing routine-healthcheck for broad schedule hygiene. Use this workflow to explain a specific lifecycle, even without source code.

## Reconstruct one logical outcome

Define success in the user's terms. Separate business identity (operation, object, recipient, period or version) from routine ID, scheduled occurrence, run, attempt, tool call and destination receipt. Mark the required completion boundary, such as drafted, submitted, accepted, delivered or acknowledged. Keep distinct recipients and legitimate revisions apart.

Draw a short timeline or branch table with event ID, predecessor, actor, state before and after, input version, effect reference and evidence level. Follow correlation and parent links across branches, including joins. Clock order alone cannot prove causality. Place hypothetical transitions on a separate path when only config exists.

## Check the reachable transitions

| Rule | Investigate | Preserve or disprove |
|---|---|---|
| L1 Entry | Compare schedule, event, manual run, retry and copied routine bindings by business identity. Resolve timezone, DST, pause, eligibility, missed slots and catch-up. | Distinct recipients, periods and intentional reruns may be valid. A skipped slot can reflect an overlap policy. |
| L2 Progress | Compare repeated actions against changed evidence, outstanding obligations and versions. Identify a reachable exit, wait event or backoff. | Bounded polling and iterative refinement can be useful. Equal text or a graph cycle alone proves no stall. |
| L3 Exit | Compare success with acceptance criteria. Inspect empty responses, refusal, truncation, tool requests, cancellation, pending approval and quiet completion. | A durable artifact can satisfy a silent job. Verify it before calling silence success or failure. |
| L4 Retry | At each layer distinguish total attempts from extra retries. Follow key scope, lifetime, payload identity, atomic claim and destination behavior. | A stable destination receipt may collapse repeated requests. Separate attempts from effects. Multiply attempt bounds only for fully nested retries of the same operation. |
| L5 Recovery | Locate interruptions before submit, after submit but before acknowledgement, and between acknowledgement and checkpoint. Check resume against durable state. | An ambiguous result needs reconciliation before replay. A missing local row alone cannot prove failure. |
| L6 Coordination | Check all, quorum or first-success join policy, waiting children, partial results, approval expiry, stale callbacks and cancellation races. | An intentionally detached monitor with an owner and stop condition may continue. Respect the contracted join. |
| L7 Budget | Trace inherited deadline, remaining spend, concurrency and retry accounting across siblings. Distinguish elapsed critical path from summed billable work. | Report observed bounds separately from hypothetical maxima. Measure missing limits before suggesting values. |
| L8 Feedback | Follow write → notification → read → next write across bots. Look for source event IDs, unchanged content, self-trigger suppression and convergence. | New versions alone need not mean progress. Stop-on-no-change and bounded reconciliation can make a cycle safe. |

## Native checks and result

On OpenMausBot v0.1.198, correlate scheduled work by routine ID and scheduled-for time. Separate manual starts, checks and webhook receipts. After downtime inspect the latest eligible occurrence and aggregated missed count. Same-routine cron overlap protection does not cover another bot's copy. Waiting can mean outstanding teammate results. A final NOTHING NEW line without attachments can suppress a report while work still ran. Verify deployed semantics for other versions.

For each issue show the shortest supported transition path and first unmet condition. Label effects confirmed, absent with sufficient coverage, or unknown. Name a safe recovery decision and its owner, never perform a replay. Include at least one interruption or negative-control test for each proposed fix.

Example: attempt 1 times out, attempt 2 returns accepted, both use key K. With no destination records, report two attempts and unknown delivery. A single matching delivery receipt establishes one confirmed delivery. Only a complete destination history or effective uniqueness guarantee supports ruling out another.
