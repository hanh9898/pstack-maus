---
name: setup-pstack
description: "Configure how pstack roles resolve models in OpenMausBot (defaulting to each bot's native configured model via inherit-parent) and optionally generate project verification skills. Use for \"configure pstack models\", \"setup pstack\", or changing pstack model settings."
---

# Setup pstack (OpenMausBot)

In OpenMausBot, each bot already has its own native model configured in **Bot Settings** (or managed by a department Chief via `list_team_setup` / `propose_team_setup`). Because of that, the recommended OpenMausBot configuration sets every pstack role in `~/.agents/pstack-models.md` to `inherit-parent`, so skills respect each bot's configured model instead of hardcoding external IDE model slugs.

## Steps

### 1. Inspect current state

- Check whether `~/.agents/pstack-models.md` exists and read its current role mappings.
- If you are a Chief configuring a team's models, inspect real available models via `list_team_setup` (never guess or invent model slugs).

### 2. Confirm configuration mode

Ask the user (with concise options via `show_widget` or chat) which setup they want:
- **Recommended (`inherit-parent`):** every pstack role uses the active OpenMausBot bot's own configured model (cleanest, zero stale IDE slugs).
- **Custom cross-model panel:** keep `inherit-parent` for single-bot roles, and note preferred distinct models/bots only for multi-model `arena` / `interrogate` panels (using only real models/bots available in OpenMausBot).

### 3. Write `~/.agents/pstack-models.md`

Write `~/.agents/pstack-models.md` cleanly (overwrite idempotently, no IDE-specific frontmatter):

```markdown
# pstack model configuration for OpenMausBot.
# `inherit-parent` means each role runs on the active bot's native OpenMausBot model.
# defaults: openmausbot-1
feature, refactoring: inherit-parent
bug-fix: inherit-parent
perf-issue: inherit-parent
hillclimb: inherit-parent
judgment and prose: inherit-parent
arena runners: inherit-parent
arena cross-judge pool: inherit-parent
swarm workers: inherit-parent
interrogate reviewers: inherit-parent
```

Replace any role line with an explicit user-confirmed model/bot only if the user chose custom overrides in step 2. Never write unverified or Cursor-only model slugs.

### 4. Confirm

Report the exact file written (`~/.agents/pstack-models.md`) and remind the user that per-bot model changes happen in OpenMausBot **Bot Settings** (or via Chief team setup).

### 5. Optional project verification offers

- If the active repo has no `verify-*` skill or scripted app harness, offer once to run **create-verification-skill**.
- If the active repo has concurrency, state-machine, or retry invariants with no formal verification skill, offer once to run **create-formal-verification-skill**.
- Move on without pushing if the user declines.
