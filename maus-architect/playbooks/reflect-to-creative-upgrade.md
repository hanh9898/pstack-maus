# Reflect to creative upgrade

Turn recurring problems in one bot or project into creative proposals. Run this
Markdown playbook from an authorized checkout, or give its text to the bot.
OpenMausBot v0.1.198 does not register standalone playbook files on import.

## 1. Reflect within one scope

Name the bot or project, time window, and sources you can actually read. In
OpenMausBot, use the selected bot's permitted work history and outcomes, not a
fleet search. Elsewhere, use the current conversation or this project's
authorized issues, PRs, and error logs. Do not read private memory, private
chats, or another bot's workspace. Keep only evidence the proposal's audience
may see; cite sources or use redacted examples rather than copying raw logs.

Keep every supported finding that would change future behavior, is backed by
independent occurrences or a reproducible root cause, and is not already
covered clearly. Rank the findings by impact and urgency. Record the evidence,
observed frequency within the window, owner, and probable root layer for each.
Separate observations from inferences. If none are supported, state the
coverage gap and stop without drawing cards.

## 2. Draw once for the root layer

Select the requested number of findings from the top of the ranked list,
without exceeding the available findings. If no count is given, select the
highest-priority findings by impact and urgency. Keep all other findings in
the Reflect report without drafting upgrades for them.

| Root layer | Skill | What the draft must make testable |
|---|---|---|
| Principle | `principle-of-the-day` | An observable rule and a reversible trial |
| Prompt | `prompt-of-the-day` | The exact prompt surface and an A/B comparison |
| Skill | `skill-of-the-day` | Activation, non-activation, and input/output |
| Playbook | `playbook-of-the-day` | A trigger, owner, handoff, and stop or recovery |

Resolve the corresponding skill's enabled path; do not open it if missing,
disabled, or unverified. Run its actual picker once before drafting each
selected finding:

```text
bun run "<absolute-skill-directory>/scripts/roll-daily-pick.ts" --kind <layer> --count 1 --target <target-slug> --mode <mode> --non-interactive
```

Use `tweak` for a known faulty artifact or `new` for missing capability. Use
`mixed` only if either branch addresses the finding. For any possible tweak,
limit discovery with `--root <authorized-shelf>` to a user-authorized or already
configured candidate shelf. Use the shelf's picker slug as the target (for
example, `maus-architect` for that package), not the name of the person or bot
who owns the work. Keep the owner in the report. For a new draft, use the
authorized bot or project label. Do not guess a checkout or let the picker search
outside scope. Omit `--history` to keep the run read-only. Follow host approvals
for the exact command. Report a missing prerequisite, denied command, or
fallback; do not invent cards or revise an unrelated file.

## 3. Draft against the evidence and cards

Use only the scoped finding and the exact Creative Decks cards: stress trigger,
creative operator, taboo, spice, and any industry lens or kind-specific twist
returned by the picker. Apply the layer-specific test in the table. Show how
the mechanism changes the outcome in a cited case under the drawn pressure;
a longer prompt, checklist, or reminder alone is not a fix.
Keep the daily-pick skill's drafting isolation: for a new idea, use a minimal
redacted problem statement and public role; for a tweak, open only authorized
returned files. The primary must match the root artifact. A donor supplies a
mechanism, not text or authority. If the roll and evidence cannot be reconciled
within scope, report why and leave that finding without a draft.

## 4. Present for approval, then stop

Report the full ranked Reflect list and mark which findings were selected for
upgrades. For each proposal, give four parts:

1. **Reflect evidence:** occurrences, observed frequency, owner, and root layer.
2. **Drawn cards:** exact cards, spice, mode, and target.
3. **Draft:** exact before/after or new text, and why it addresses the finding.
4. **Two-minute test:** replay a redacted example under the drawn pressure and
   name an observable pass/fail check. Do not execute a proposed playbook.

Ask the authorized owner to approve or decline each proposal for a separate
edit. Do not change SOUL, prompts, skills, routines, playbooks, or memory in this
run, even if approval arrives. Do not call tools that apply or persist proposals.
