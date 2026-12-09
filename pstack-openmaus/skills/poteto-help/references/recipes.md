# Prompts worth copying (OpenMausBot)

Swap in real paths, skills, and done checks. Informal wording works.

## Understand

- `Using poteto-mode, read <thread/ticket> and restate the underlying issue in plain words.`
- `Use in-your-own-words on this ask: <long or messy ask>`
- `Use sharpen on this prompt before I send it: <draft prompt>`
- `Use reframe on what I'm building: <description in your own words>`
- `Using poteto-mode, investigate why <symptom>. Give me what we know, the evidence, and top hypotheses. Don't change code yet.`
- `Use how to explain <subsystem>, then why to find why it changed recently.`
- `Use recall on my work on <topic> from the last 7 days, then check <issue>.`
- `Use teach to explain why you chose this approach over <alternative> and what you traded off.`
- `Using poteto-mode session-pickup, take over this branch, read the decision log, and continue without redoing finished work.`

## Build

- **Bug:** `Using poteto-mode: <symptom>. Repro first, then fix and verify on the real artifact.`
- **Bug in an app:** `Using poteto-mode: repro this with verify-<app>, fix it, and show before/after proof.`
- **Bug with a cheap test:** `Using poteto-mode: repro <bug> first, use tdd for the failing test, then fix and rerun.`
- **Feature:** `Using poteto-mode: add <behavior>. Keep <existing output> unchanged. Verify both.`
- **Refactor:** `Using poteto-mode: refactor <code> into one module with zero behavior change. Pin current output first and prove equivalence after.`
- **Perf:** `Using poteto-mode: <operation> takes <time> on <fixture>. Profile it, fix the measured limiter, show before and after.`

## Design and plan

- `Using poteto-mode prototype: build 2–3 quick throwaway options for <feature> with evidence to compare.`
- `Using poteto-mode: we need <feature>. Run architect first and resolve open questions with a quick prototype. Stop for my review before implementing.`
- `Run arena for competing approaches to <problem> and graft the best parts.`
- `Using poteto-mode multi-phase-plan: turn this design into small verifiable PRs/MRs, each with concrete verification steps. Do not implement yet.`

## Review and ship

- `Run interrogate on the whole branch skeptically. Report only findings proven by a real run. Don't apply fixes.`
- `Run no-prose on <dir or repo> to encode enforceable rules in lints/tests and cut redundant docs.`
- `Use create-formal-verification-skill to verify <property> in <module>.` (Later: `maintain-formal-verification-skill`.)
- `Run swarm to check every package under <dir> against its check script and return one report.`
- `Using poteto-mode: run no-comments, prepare the PR/MR description with evidence, and stop for publish review (or open it if pre-approved).`
- `Using poteto-mode babysit (check mode): report the current state of PR/MR <number>.`

## Department (multi-bot)

- **Gated delivery:** `Run department-gated-delivery for <work item>: send me the scope approval packet first, assign an isolated writer, run department-independent-review on the pinned commit, and pause at publish approval.`
- **Executive catch-up:** `Use department-ketchup (department-executive-ketchup): verify live state across all active bots and list every call waiting on me first.`
- **Policy change & drift guard:** `Follow department-policy-change to update <rule> across all 5 surfaces and verify zero drift before reporting done.`
- **Incident recovery:** `Run department-incident-triage on <stalled thread>: check partial side effects first, apply retry cap <= 2 or escalate in 2 lines if human-only.`
- **Parallel sandbox run:** `Follow department-parallel-sandbox-run for <items>: allocate disjoint worktrees, ports, and container names, check free RAM first, and clean up each envelope on completion.`
- **Design bakeoff:** `Run department-design-bakeoff for <architecture choice>: dispatch 2–3 isolated options, have an independent reviewer cross-judge blind, and return one approval packet.`
- **Department audit:** `Run department-onboarding-and-audit on <department> (read-only): check role boundaries, skill bloat, duplicate automations, and drift.`

## Away and back

- `Using poteto-mode: work in a fresh worktree off <base>. Done means <checks>. Keep a show-me-your-work decision log. Stop at <checkpoint> or if stuck after 2 rounds.`
- `Use show-me-your-work to audit what happened on <decisions.tsv> and give me the Attention summary.`
- `Use ketchup to catch me up on this chat since my last message and list every decision waiting on me.`
- `Use reflect to capture durable learnings from this session as proposed skill edits or structural checks.`
- `Use bro to restate that last reply in plain words.`
