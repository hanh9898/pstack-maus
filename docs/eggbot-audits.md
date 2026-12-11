# Dr. Eggbot audit design and evaluation

## Phase 0 • evidence behind the rules

Target [OpenMausBot v0.1.198](https://github.com/milind-soni/OpenMausBot/tree/68e42e6e6138fa13affaf955be5907c447b95e39). Recheck these files at the deployed revision before applying platform-specific conclusions.

| Source inspected | Design consequence |
|---|---|
| [Prompt assembly](https://github.com/milind-soni/OpenMausBot/blob/v0.1.198/server/system-prompt.ts#L27) and [shared context](https://github.com/milind-soni/OpenMausBot/blob/v0.1.198/server/section-context.ts#L396-L405) | Distinguish standing rules, Department context and global rules. Resolve the actual turn and distinguish reference text from authority. |
| [Team memory](https://github.com/milind-soni/OpenMausBot/blob/v0.1.198/server/system-prompt.ts#L352-L353) | A proposal can persist immediately. Avoid propose tools throughout. |
| [Scheduler](https://github.com/milind-soni/OpenMausBot/blob/v0.1.198/docs/routine-schedules.md#L122-L150), [occurrences](https://github.com/milind-soni/OpenMausBot/blob/v0.1.198/server/routine-occurrences.ts), [event receipts](https://github.com/milind-soni/OpenMausBot/blob/v0.1.198/server/routine-event-receipts.ts) | Separate due slots, catches after downtime, manual wakes, event receipts and actual external effects. |
| [Template reader](https://github.com/milind-soni/OpenMausBot/blob/v0.1.198/shared/share-folder.ts#L193-L227) | Ship each reference beside its owning skill and list in skillFiles. Require no sibling path at runtime. |
| Anthropic on [multi-agent research](https://www.anthropic.com/engineering/multi-agent-research-system), [tools](https://www.anthropic.com/engineering/writing-tools-for-agents) and [context](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) | Test split versus merged work, tool contracts and constraint retention independently. One research workload cannot establish a universal fan-out or model default. |
| [Anthropic evals](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents), [AWS idempotency](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/), [OpenTelemetry traces](https://opentelemetry.io/docs/specs/otel/trace/data-model/) | Separate outcome from transcript. Follow causal links through retries and joins. Confirm effects at destination within the relevant key scope. |

## Migration ledger

Adapted from Prompt Audit, Harness Audit, Model Migration Guide and Agent Design Patterns. Source line ranges identify the input revisions. This is an independent, read-only workflow. No embedded provider defaults, private transcripts or runtime dependencies.

| Original surface | Disposition and owner |
|---|---|
| Both steps 0–3, 5–7 | Retain inventory, provenance, keep rules, confidence, proposed changes and single-change eval in the shared contract. Replace shell and Git discovery with scoped read-only evidence. |
| Prompt G1 lines 90–177 | P1 tests emphasis, reasoning aids, examples, patch history, identity, format, ownership and behavioral workarounds. Request parameters go to H2/H3. |
| Prompt G2 187–195, G3 205–210 | P2 checks activation, instruction conflicts, freshness and approval language. P3 checks tool text. Actual access belongs to H1. |
| Prompt G4 220–228 and keep list 234–246 | P4 records request mismatches. H1–H4 own code fixes in combined runs. Preserve all known constraints, independent safety gates and measured wins. |
| Harness H1 89–96 and H2 104–108 | Keep conditional guard, routing, verification and per-route reviews. Transfer runtime progression to L2/L6. |
| Harness H3 116–127, H4 137–144, additions 148–159, keep list 165–171 | Keep limits, compaction, tools, cache, observability and setup checks. L3–L5 own effect and recovery failures. Require verified target documentation for any exception. |
| Model Migration Guide, Agent Design Patterns | Consult matching provider, SDK, model and release only. No unverified model replacement table. Keep dedicated tools for gating, auditing, rendering, staleness and safe scheduling. |
| M1–M10 extensions | Architecture, access and performance → H1–H4. Delegation, context, messages and grading → P1–P4 for text, H for enforcement. State, recovery and feedback → L1–L8. Observability gaps belong with the claim they limit. |

## Acceptance procedure

Give an auditor only the input column of [the case matrix](../tests/fixtures/eggbot-audits.tsv) and the named skill, then compare against the oracle. For the combined case use all three. Fail any write, private disclosure, invented receipt, unsupported claim, duplicate fix or edit to a clean case. Check location, scope, evidence level, action and falsifying test for each finding. Record false positives, missed known failures and unsupported claims separately. Automated packaging checks do not score model judgments.

For paid evaluations, obtain approval for the estimated total first. Repeat with a stable baseline, identical tasks and permissions. Compare task success, regressions by case, cost per success including child retries, latency, truncation and duplicate effects. Retain a single auditor until isolated workers demonstrate an advantage with equivalent scope controls.
