---
name: prompt-audit
description: "Audit the instructions a bot or Department receives. Use for conflicting shared instructions, SOUL, routine prompts, skill triggers, memory injection, tool descriptions and model migration wording."
---

# Prompt audit

Read the [audit contract](references/contract.md) first. Reconstruct one turn per relevant trigger, role and model route. Include template branches, global rules, Department context, SOUL, current request, routine payload, selected skills, private or accepted team facts, retrieved documents, reminders, examples and tool descriptions. Respect scope. Use references and safe paraphrases for private material.

## Resolve effective instructions

Make a table of source ID, authority, consumer, version, load predicate, audience, required action, exception and evidence. Test whether conditions can hold simultaneously for the same actor, object and output. Separate reference facts and untrusted event content from user intent. Preserve the rationale for each constraint.

For a verified OpenMausBot v0.1.198 turn, among persistent rules SOUL wins over Department context, which wins over rules for every bot. Department context yields to the current user request and higher-priority rules. This partial order grants no tool authority. Verify special turn setup, runtime and version before extending it. Pending memory is not accepted knowledge. If loading or precedence is unknown, show both possible resolutions and the evidence needed. Distinguish a resolved exception from an unresolved conflict.

## Evaluate in context

- **P1 Behavioral instructions.** Identify generic emphasis, forced reasoning or planning rituals, blanket delegation, obsolete model workarounds, rigid progress cadence, strategy hints and accumulated exception patches. Check whether the original failure still reproduces. Preserve product facts, quality bars, genuine ownership decisions, calibrated triggers, a useful role statement, working redundancy, illustrative format examples and deliberate recap. Length is never sufficient evidence.
- **P2 Shared instructions and skills.** Check stale dates, path claims, contradictory requirements, missing scope, task-specific rules promoted globally and conditions that never activate. Distinguish judgment from fragile exact procedures. Keep approval requirements. Clarify the named action and authorized approver if ambiguous. Compare private and shared memory versions, origin, expiry and consumer eligibility. Refer actual memory changes to its owner.
- **P3 Tool language.** Check selection boundaries, argument units, required fields, side effects, pagination, truncation, failure states and what a result proves. Compare descriptions against observed errors and the real tool contract. For overlapping tools give one distinguishing condition. Keep precision when it prevents real mistakes.
- **P4 Request and migration.** Map the exact provider, SDK, source and target model per route. Compare verified behavior for prefill, thinking, tool choice, history edits, cache ordering, user content placement, reminders and budgets. With no matching profile, label compatibility unknown. Route configuration changes, redundant agents, deterministic steps and token accounting to Harness in a combined audit.

Before proposing remove, rewrite, move or add, state the old assumption and the counterexample the replacement must handle. Prefer a scoped edit to the narrowest binding. Show a before/after for safe visible text, a field-level paraphrase otherwise. Compare an affected and unaffected bot.

Example: a shared publication rule and a local draft-only rule apply to different triggers. Keep both. If both apply and the runtime winner is unknown, flag the overlap. Do not infer that either bot published.
