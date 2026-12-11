---
name: harness-audit
description: "Audit bot and multi-agent runtime design, Department permissions, tool and skill bindings, shared memory, context assembly, model settings and costs. Use for architecture reviews or a full Dr. Eggbot audit."
---

# Harness audit

Read the [audit contract](references/contract.md) first. For full audits coordinate the three enabled lenses once using that contract. Accept a scoped export, authorized runtime views or a safe source snapshot. Report which enforcement layers remain invisible.

## Map the system

Trace user or routine → bot → role or child → tool → state or destination. Annotate caller identity, principal used for the action, trust boundary, grant, approval, effect owner and response. Inventory every route's provider, model, SDK, settings, budget visibility and provenance. Separate model capability from application requirements, measured values and facts only the host knows.

For each shared resource distinguish live reference, pin and independent copy. Trace namespaces, retention, writers, stale-write checks, ownership on conflict, read-after-write visibility and version recovery. Compare intended privileges, effective grants and exercised actions separately. On OpenMausBot distinguish global library availability, enabled skill per bot, visible Department, actual target access and connector principal. Importing a copy does not upgrade a running bot. A memory search cannot prove a complete inventory.

## Review four groups

- **H1 Guards and topology.** For each classifier, specialist, reviewer, fixed script, forced todo, reset and read gate ask which failure or constraint it addresses. Compare single loop, skill, deterministic tool and isolated agent where applicable. Retain independent safety checks, stale-write guards, user-visible workflows, approval boundaries, measured context isolation and necessary parallel work. Keep typed tools when gating, rendering, auditing or scheduling matters. Consider deferred discovery for rarely used tools and filtering large results before context. Never broaden permissions for convenience.
- **H2 Per-model behavior.** Inspect delegation, verification, progress updates, autonomy and batching per route. Preserve acceptance checks and host restrictions. Recommend a setting change only with matching target documentation, version and affected callers. Keep the mechanism. Do not transplant Claude advice to another provider.
- **H3 Mechanics.** Inspect model support, stop reasons, output and thinking limits, histories, forced re-extraction, stale reminders, budget visibility, long-running tool completion and denial messages. Compare claimed restrictions to hard enforcement at each callable path. Check whether retries, parent tasks and children share spend accounting. Refer temporal defects to Loop.
- **H4 General reliability.** Inspect unstable cache prefixes, tool order, mid-session changes, truncation markers, formatting overhead, parsed text calls, empty replies, setup/resume effects, silent errors and missing telemetry. Distinguish in-session pruning, compaction and durable memory. Check preservation of open tasks and evidence. Add an unattended failure-report path, relevant date or elapsed time only if needed and missing.

## Decide and verify

Keep measured wins. Treat effort, caps, concurrency, rate limits, token budgets, timeout and compaction thresholds as measurements. Never guess values. With verified target evidence only, isolate rejected fields, or consider restoring a below-default compaction trigger or below-minimum unenforced visible budget when no target measurement exists. Record source, prior value, uncertainty and rollback. Otherwise flag or measure.

For architecture changes compare equivalent tasks across the existing path and one alternative at a time, including hard failures and boundary checks. Account for retries, schema and summary overhead, cache reads/writes and every child. If usage or pricing is absent give a formula and missing inputs. A cheaper call can still raise total cost per completed task.

Example: A and B expose the same lookup tool under different authenticated principals. Keep that boundary. If A can publish despite a draft-only policy, locate the effective grant and propose a change scoped to A. A tool name in an export alone cannot establish access.
