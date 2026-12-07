# Creative Decks v2

Each proposal draws one stress trigger, one creative operator, one taboo, and
one twist for its kind. Items at spice 2 or 3 also draw a cross-industry lens;
spice 1 has an independent 50% chance per item.

Make the cards change the artifact. Use the stress trigger as a test case,
apply the operator and twist to the design, and translate any lens into a
concrete mechanism. If cards pull in different directions, respect the taboo
and keep all existing safety and approval requirements.

## Stress triggers

### User interaction and product context
- The user changes direction mid-sentence after work has already started.
- The user pastes a screenshot or link with zero explanation.
- The user asks "why didn't you just do X?" after a long run.
- A hurried manager reads the output cold on a phone while walking.
- Two teammates give conflicting priorities in the same thread.
- The user wants something weirder and rejects the safe first draft.

### Scale, time, and routine fatigue
- The bot runs unattended at 03:00.
- Volume rises tenfold overnight.
- The task must produce a usable result in 90 seconds or abort cleanly.
- A recurring job hits its 100th run and everyone has stopped reading it.
- A decision that was right six months ago is now quietly hurting the team.
- The first draft is already good enough to ship if you delete half of it.

### Ambiguity and technical constraints
- Only 20% of the context window remains.
- The spec is 40 pages long and contradicts itself halfway through.
- The handoff is stale, missing a decision, or points to a dead link.
- The user sends exactly three words.
- An external tool returns a 502 midway through the work.
- The happy path works on run one, then silently breaks on run two.

### Trust, mistakes, and learning
- The bot was confidently wrong yesterday and nobody caught it until prod.
- A teammate bypassed the bot and did the task by hand because the bot felt slow.
- Two bots disagree on the same artifact.
- Every automated check passes, yet the user still hates the result.
- A first-time operator joins with zero docs and zero tribal knowledge.
- You have to explain a mistake to a customer in two plain sentences.

## Creative operators

### Cutting and compressing
- Delete an entire step and preserve the safety property it served.
- Cut the output length in half while doubling its decision power.
- Replace a paragraph of explanation with one concrete example or table.
- Make stale state expire instead of asking someone to clean it up.
- Turn a prose rule into a hard, measurable limit.
- Collapse a multi-turn Q&A into one opinionated default with an easy undo.

### Reversal and incentives
- Reverse two steps: verify before planning, or write the failure report before the feature.
- Argue the strongest opposing case against your own proposal first.
- Design for a user who ignores 90% of what you write.
- Make the cheapest wrong move impossible instead of documenting the right move.
- Optimize for the person who has to undo this next month.
- Treat silence as a signal instead of waiting indefinitely.

### Creative leaps and expansion
- Show two wildly different options side by side instead of one safe average.
- Turn a recurring complaint into an automatic pre-flight check.
- Prototype a throwaway version first to uncover the real question.
- Surface the one important question the user has not thought to ask yet.
- Transplant a winning mechanic from an unrelated workflow into this one.
- Make the output self-updating so it stays true next week without a manual rerun.

### Roles and boundaries
- Separate permission to read from permission to write.
- Split one blurry role into a fast scout and a careful finisher.
- Require every claim to carry its own proof link or be cut.
- Switch from pull (user asks) to push (bot surfaces one high-signal anomaly).
- Swap the audience: write for a busy decision-maker, not the author.
- Add an explicit "what I did not verify" budget line.

## Cross-industry lenses

### Craft, design, and editing
- Michelin kitchen: mise en place, separate prep completely from service.
- Japanese woodworking: joints that lock tightly without extra glue or fasteners.
- Swiss watchmaking: tiny visible tolerances and zero hidden slack.
- Film editing: enter the scene late, leave early, cut every beat that drags.
- Newspaper front page: inverted pyramid where headline and lede carry the whole story.
- Urban architecture: desire paths, pave where people already walk.

### Biology and ecosystems
- Immune system: remember past failures, stay completely silent when healthy.
- Mycelium network: route resources to stressed nodes without a central boss.
- Ant pheromone trails: reinforce paths that work, let unused ones evaporate.
- Bonsai pruning: cut healthy branches so the core silhouette stays unmistakable.
- Coral reef symbiosis: two narrow specialists trading exact, typed outputs.
- Circadian rhythm: batch heavy maintenance while everyone sleeps.

### Games and sports
- Chess clock: cap each side's thinking budget independently.
- Speedrunning: find the shortest legal route and skip decorative steps.
- Poker pot odds: size effort to real upside and fold early on bad hands.
- Jazz improvisation: tight shared tempo, full freedom inside each solo.
- Relay baton pass: overlap in the handoff zone so speed never drops to zero.
- Tabletop RPG GM: keep momentum alive and resolve edge cases with one fair rule.

### High-stakes systems and economics
- Air traffic control: explicit readback and positive transfer of control.
- Emergency triage: sort by urgency and reversibility, not arrival order.
- Courtroom advocacy: steelman the strongest opposing case before resting yours.
- Behavioral economics: make the safest choice the zero-effort default.
- Scientific peer review: falsifiable claim plus reproducible check, no vibes.
- Submarine watertight doors: contain a leak to one compartment so the boat stays afloat.

## Taboos

- Do not add a checklist.
- Do not add lines to the baseline (replace rather than append; for new drafts, compare with a plain baseline).
- Do not add a confirmation step; retain existing required approvals.
- Do not add generic reminder or warning text.
- Do not introduce another bot or role.
- Do not use vague quality words ("thorough", "careful", "high-quality", "robust").
- Do not propose a dashboard, report, or weekly digest nobody asked for.
- Do not push the hard decision back onto the user without a concrete recommendation.
- Do not rely on the model "remembering to be disciplined"; enforce it by structure or limit.
- Do not add a new config flag or knob; pick a smart default.
- Do not explain the theory before showing the concrete artifact.
- Do not hedge with "it depends"; commit to one sharp rule and name when to break it.
- Do not add logging or telemetry unless something acts on it automatically.
- Do not slow down the happy path to guard a 1% edge case.
- Do not solve a design problem by making the prompt longer.
- Do not invent new jargon or a framework name when plain words work.

## Kind-specific twists

### Principle twists
- Phrase the principle as a falsifiable bet that can be proven wrong in a week.
- Explicitly name what good thing you are willing to sacrifice to uphold it.
- Write it so a newcomer can apply it in 10 seconds without asking anyone.
- Turn an unspoken team habit into one sharp, testable law.
- Design it to fail loudly on violation instead of degrading silently.
- Keep the entire principle under 40 words.

### Prompt twists
- Change the output shape so sloppy reasoning becomes impossible to hide.
- Open with a one-line kill-switch condition that stops bad work early.
- Force one concrete counter-example before committing to the final answer.
- Rewrite in direct second-person commands with zero polite filler.
- Split one overloaded prompt into a fast draft pass and a ruthless critique pass.
- Anchor the tone with one real Good vs Bad pair instead of abstract adjectives.

### Skill twists
- Make step one a 10-second smoke check that fails fast on bad preconditions.
- Offload the part LLMs hallucinate to a tiny deterministic script.
- Design the workflow so stopping halfway still leaves a clean, usable artifact.
- Add an explicit anti-trigger so the skill refuses the wrong kind of request.
- Produce a reusable artifact instead of a one-off chat reply.
- Delete every branch except the two that handle 90% of real runs.

### Playbook twists
- Add an explicit rollback trigger if step two shows early signs of drift.
- Define the exact handoff artifact between every pair of stages.
- Parallelize the slow read phase before a single clean write phase.
- Include a 5-minute safe dry-run drill anyone can execute without touching prod.
- Put a hard timebox on each stage with one clear default escalation.
- Make the final step clean up its own temporary state automatically.

## Spice levels

1. Practical: ship in one focused PR; name the check that makes it safe.
2. Unconventional: invert a sequence, borrow a mechanism, or change structure.
3. Wild: break a default assumption first, then cut back to a reversible trial.

## Shelf and history

Only tweak draws discover candidate file names. The picker prefers the
current project and checks sibling skills in its own add-on folder, beside a
local `bot.md` or `team.md`, or in the running bot's native OpenMausBot
workspace. A native workspace uses its ID as a label. If you know the running
bot's slug, pass `--workspace-target <slug>` alongside `--target <slug>` for a
named tweak. This only labels the current workspace; it does not open another
bot's files. It uses only the newest cached
revision of each Devin plugin on Linux.
It also checks `~/.cursor/skills`, `~/.claude/skills`, and `~/.agents/skills`
as `cursor`, `claude`, and `codex`. Missing locations are ignored.

For an unpinned new draft outside OpenMausBot, the target is the current
project. When the working directory is home, only immediate Git checkout
names under `~/repos` are eligible as new-draft labels; the picker does not
scan those checkouts or select one as a root. If there is no project, it can
use installed source names or fall back to `current-project`. OpenMausBot
workspaces and templates keep the Maus targets. `--surprise` rolls 1–3
proposals unless an explicit count is supplied (up to 5).

`--root` is optional and replaces discovery with just the authorized
directory supplied. It can be a target folder or a shelf with named
target folders. Target names with spaces are converted to lowercase
hyphenated slugs for lookup. Candidate names:

| Kind | Candidate paths inside a target |
|---|---|
| Principle | `principles/*.md`, `skills/principle-*/SKILL.md` (not the `principle-of-the-day` generator) |
| Prompt | `SOUL.md`, `bot/SOUL.md`, `prompts/*.md`, `handoffs/*.md`, `bot.md` / `team.md` (or `routines/*.md` when there is no manifest) |
| Skill | `skills/*/SKILL.md`, excluding principle skills |
| Playbook | `playbooks/*.md`, `skills/*/playbooks/*.md` |

Other target folders may provide a donor (same candidate rules). The picker
does not traverse symlinked folders or read local candidate contents. If it
runs out of candidates, mixed or surprise draws that need a primary report a
fallback to new; an explicit tweak mode fails instead. Prefer unique targets;
an explicit target always wins. Cards and file paths never repeat within a run.

Optional `--history` takes a bot-private scratch JSON path (existing parent
directory). It keeps hashes of the last 14 successful runs, never source text
or paths. The picker prefers unseen cards across all five layers, including
twists and drawn lenses, and prefers unseen candidates. A small deck is
reused when necessary. Omit the flag for a stateless run.
