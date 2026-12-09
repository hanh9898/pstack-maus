---
name: show-me-your-work
description: "Keep a reviewable TSV decision trail for long-running or unattended work (what, why, evidence, result), audited against real OpenMausBot run artifacts."
---

# Show me your work (OpenMausBot)

Keep one canonical append-only decision log for long-running or multi-phase runs.

## The format

A single TSV file, one row per decision. Cells stay single-line. Evidence is a pointer, not prose.

Copy `references/decision-log-template.tsv` (the header row) to start a clean log. Columns:
- **ts:** ISO8601 timestamp.
- **phase:** The phase or workstream (`frame`, `design`, `verify`, `fix-1`, `start`).
- **decision:** What was chosen or done, one line.
- **why:** Plain-spoken reason (no jargon tags).
- **evidence:** Concrete pointer (`commit SHA`, PR/MR number, `file:line`, test output path, screenshot or artifact path).
- **result:** Observable state (`tests green`, `reverted`, `INCONCLUSIVE`, `open`).

## Logging a row

Write each entry in plain words and apply `unslop`. Run `scripts/log.sh <logfile> <phase> <decision> <why> <evidence> <result>`. The script sets `ts`, adds the header on first use, and sanitizes tabs, newlines, and formula prefixes.

Log decisions, verified units of work, changes of direction or reverts and what prompted them, blockers, and fixed gates. Skip trivial steps.

When resuming an existing log in a new run or thread, read its last rows first and add one `start` row naming the prior `ts` range and current run/thread id.

## Where it lives

By default the log is a local working artifact (`decisions.tsv` in the task/work directory, or `.audit/<task-slug>.tsv` when several efforts run at once), left out of git unless a reviewer needs it committed.

## Rules

- Append-only: supersede a wrong call with a new row; never edit or delete history.
- Prefer evidence produced by repeatable scripts over hand-made one-offs (`principle-encode-lessons-in-structure`).

## Audit the log before handover (OpenMausBot)

1. **Self-audit against real artifacts:** Check this run's rows against the active conversation, scoped `session_search` results, `git log`, and workspace artifacts (do not look for Cursor/Claude/Codex filesystem transcript folders). Confirm every row maps to a real decision/action and every evidence pointer resolves. Append superseding rows for any gap or inaccuracy.
2. **Independent review of the trail:**
   - Follow the active department's review routing (`openmausbot-harness`): if a designated read-only reviewer bot owns independent review, hand off the log path and head/artifact pointer through the coordinator rather than self-reviewing.
   - In a standalone bot setup without a separate reviewer bot, open a fresh read-only review pass via `start_thread` (ideally on another vendor's model) to scan for weak evidence, skipped verification, or risky choices.
3. **Attention section:** End the handover reply with an `Attention` section listing the reviewer (bot or model, or `self-audited only` if no independent reviewer was available) and any flagged rows (`No flags` is valid).

## Reviewing the trail

Read the log from top to bottom. Follow the evidence pointers and spot-check the claims. Use `column -s$'\t' -t decisions.tsv` to align the columns in a terminal. GitHub and GitLab display committed TSVs as tables.
