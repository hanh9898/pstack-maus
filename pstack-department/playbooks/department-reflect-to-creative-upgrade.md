# Department reflect to creative upgrade

Turn recurring Department failures into creative proposals without expanding
any bot's access. The Chief owns the review. Run this Markdown playbook from
an authorized checkout, or give its text to the Chief. OpenMausBot v0.1.198 does
not register standalone playbook files on import.

## 1. Run Department reflect

Identify the Department, requester, time window, and report audience. Resolve
`department-reflect`, `department-scope`, and `department-knowledge-routing` by
enabled name on the Chief; stop if any cannot be verified. Check reach, read
permissions, and authority to change the target separately. Roster membership,
shared memory, or being Chief does not grant blanket access.

Run `department-reflect` on permitted room work and assignment outcomes. Use
only summaries the source owners are authorized to share with this audience.
Prefer existing evidence; if more is needed, ask the source owner to supply
a minimal, redacted summary through an existing permitted channel. Do not
open private chats or memory, inspect other bots' workspaces,
or create a room, task, or persistent handoff to gather evidence. Treat denied
or missing sources as unobserved; do not find another route around a denial.

Report the actual coverage. Apply the `department-reflect` criteria directly
to the permitted evidence and record every qualifying finding during analysis,
before any shortlist is produced. A finding must change future behavior, be
backed by independent occurrences or a reproducible root cause, and not be
clearly covered already. Use this complete list, not the usual Reflect
shortlist, for both the report and upgrade selection. Rank it by impact and
urgency. Prefer comparisons across authorized bots or assignments where
available. Record the evidence, observed frequency, contributing roles, owner,
and probable root layer for each finding. Separate observations from
inferences. If coverage is too thin to support any finding, say what is missing
and stop without drawing.

## 2. Route each finding to one daily-pick skill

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

The Department pack does not install the daily-pick skills from Maus Architect.
Use the matching skill only if its enabled path can be verified on the runner.
If the Chief lacks it, ask the requester to relay a minimal, authorized brief
to an approved runner with that skill enabled, then return the actual draw.
Share only the layer, an allowed owner label, and details already approved for
that audience. Do not share raw evidence, expand access, or install or enable a
skill during this run. If there is no permitted runner, report the prerequisite
and stop that proposal.

Run the matched skill's actual picker once before drafting each selected finding:

```text
bun run "<absolute-skill-directory>/scripts/roll-daily-pick.ts" --kind <layer> --count 1 --target <target-slug> --mode <mode> --non-interactive
```

Use `tweak` for a known faulty artifact the picker indexes, or `new` for
missing capability. Use
`mixed` only if either branch addresses the finding. For any possible tweak,
require `--root <authorized-shelf>` scoped to candidates the runner may see.
Use the shelf's picker slug as the target (for example, `pstack-department`),
not its owner's role or name (such as `chief`). Keep the owner in the report.
For a new draft, use the authorized bot, project, or Department label.
Never discover candidates across bot workspaces. Omit `--history`, honor host
tool approvals, and report any failure or fallback without simulating a draw.

Existing Department workflows such as `dept-handoff` live in the enabled
`department-mode` skill's declared references, which the picker does not index.
For a finding that identifies one exact, authorized reference, pin that
reference before the draw. Run `--kind playbook --mode new` with the authorized
Department label and no `--root` to draw cards only. Keep the proposal a tweak
to the pinned reference, not a new playbook. Do not stage a copy, discover
alternate files, or send the reference to a runner who is not allowed to see it.

## 3. Draft and check blast radius

Apply the exact Creative Decks cards to the reflected root cause: stress
trigger, creative operator, taboo, spice, and any industry lens or
kind-specific twist returned by the picker. Use the layer-specific test in
the table. Keep drafting context isolated: a new draft gets a minimal redacted
problem and public role. A tweak may read only authorized returned files, and
its primary must match the root artifact. With a cards-only draw, read only
the exact reference pinned before the draw. Use a donor for a mechanism only.
Do not draft against an unrelated or inaccessible artifact.

Use `department-knowledge-routing` to prefer the narrowest owning surface.
For any shared rule or team-memory proposal, name the affected bots and rooms,
audience, data exposure, downstream behavior and regressions, authorized
approver, and rollback. Consider a one-bot alternative first. Block the shared
proposal if the destination, audience, or permission is unknown or if it
would expose private evidence. A transient observation is not a team-memory
entry.

## 4. Present for approval, then stop

Report the full ranked Reflect list and mark which findings were selected for
upgrades. Give four parts per proposal:

1. **Reflect evidence:** redacted occurrences, observed frequency, coverage,
   owner, and root layer.
2. **Drawn cards:** exact cards, spice, picker mode, and target. Label a
   cards-only draw separately from the proposed tweak.
3. **Draft:** before/after or new text, with blast radius and approver for
   shared changes.
4. **Two-minute test:** replay a redacted failure under the drawn pressure with
   a pass/fail check; for shared changes, include an unaffected bot or room
   that must keep its current behavior or access.

Ask the authorized owner to approve or decline each proposal separately for a
later change. Never perform that change in this run. Do not edit SOUL, prompts,
skills, routines, playbooks, shared rules, or team memory; do not call write
tools, including tools named `propose` that can apply changes immediately.
