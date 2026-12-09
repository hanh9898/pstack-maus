---
name: no-prose
description: "Audit unstructured agent-facing prose, replace enforceable rules with code, types, lints, and tests, and prune remaining text by blinded ablation. Use when auditing or pruning agent docs, rules, and skills."
---

# No prose (OpenMausBot)

Audit unstructured agent-facing text in scope, replace enforceable rules with executable code, types, lints, or tests, and keep only prose that proves its value under blinded ablation.

Scope defaults to the active repository root, or to the directories, skills, or bot instruction files the caller names.

## 1. Inventory and classify

List every unstructured agent-facing file in scope: `AGENTS.md`, `CLAUDE.md`, repo rules/skills folders, OpenMausBot shared skills (`~/.openmausbot/skills-library/skills/**`) or bot standing instructions (`SOUL.md`, shared context) when explicitly in scope, and architecture/spec docs. For multi-file audits, record each file's byte size and total bytes before and after edits. Classify each individual claim (not just whole files) into:
- restates code or types;
- mechanically enforceable;
- irreducible judgment call.

## 2. Enforce first and delete dead prose

Apply **principle-encode-lessons-in-structure** before ablating any prose.

1. Delete claims that restate code, types, package scripts, or rules an existing linter or compiler check already enforces.
2. Convert remaining mechanically enforceable claims in scope into types, typed APIs, lints whose error messages name the replacement, or tests. Verify each new check fails on a real violation, then delete the replaced prose completely. Never leave duplicate prose beside the check.
3. Never delete an operational, runtime, or security rule based on a speculative sketch for code you did not inspect or edit. Keep operational, risk, and policy guardrails until real enforcing code exists and passes verification.
4. Shrink always-on root files (`AGENTS.md`, `CLAUDE.md`, `SOUL.md`, shared context) to concise survivors that checks cannot catch. Keep task-specific judgment calls in on-demand skills instead of moving them into always-on files.

If zero prose survives Step 2, or if reviewing a single short file whose only survivors are concise unencodable operational or policy guardrails, stop here and reply concisely without ablation ceremony. When the caller only asked for an audit and pruned files across multiple docs, close with a brief pointer to Step 3 for surviving prose.

## 3. Run a blinded ablation eval on surviving prose

Follow **poteto-mode**'s `playbooks/eval.md` for blinding and grading hygiene whenever surviving prose remains to justify:

1. Pick 1–2 representative real tasks from the repository, each with an objective rubric and automated stress or probe tests.
2. Pre-register the prune rule before running any arm (e.g., drop the larger text set unless its median beats the smaller set by at least 2 points with no probe regressions).
3. Run 3 fresh isolated replicates per condition via `openmausbot-harness` (`start_thread` or isolated worktrees) on clean commits that differ only in the text under test:
   - Condition A: full current instructions and skills.
   - Condition B: domain-only instructions.
   - Condition C: minimal root instructions only, with zero skills and zero extra docs.
4. Audit each run's actual conversation history, tool calls, and artifacts (via authorized OpenMausBot thread views, never external IDE folders) for actual file opens and leaks. Distinguish files actually opened from files merely sitting in context, and flag any cross-condition read of git history, sibling branches, or other runs.
5. Grade blinded diffs and built artifacts only. Strip branch names, commit SHAs, and run notes before grading. Score with automated probe tests plus an independent judge (`openmausbot-harness`: separate reviewer bot or fresh `start_thread` on another vendor's model), counterbalancing order for pairwise comparisons.

## 4. Report, prune by the rule, and encode failures

1. Report the scorecard across Conditions A, B, and C with medians, replicate spreads, probe pass rates, and byte sizes before and after.
2. List every doc and skill never opened, every leak or blinding defect found, and every case where extra text helped or hurt.
3. Delete every doc, rule, or skill that fails the pre-registered prune rule (honoring approval rules for shared skills/instructions). Never rationalize keeping prose that missed the bar.
4. Convert every recurring failure mode seen across replicates into a test, type, or lint instead of adding new prose.
