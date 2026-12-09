---
name: automate-me
description: "Use for \"automate me\", \"create/update/refresh my -mode skill\", \"turn/capture my preferences or working style into a skill\", or wanting bots to follow how the user works. Drafts or revises a personal -mode skill from OpenMausBot history and user answers."
---

# Automate me (OpenMausBot)

A guided flow for turning the user's recurring working conventions into a personal `-mode` skill (e.g., `jay-mode`, `priya-mode`) that OpenMausBot bots can follow cleanly across projects.

This skill sequences three parts: an evidence pass over authorized OpenMausBot history, direct structured questions for the user, and clean authoring via `writing-for-agents` + `unslop`.

## Flow

### 0. Check for an existing mode skill

Check existing skills via `skills_list`, `~/.openmausbot/skills-library/skills/*-mode/SKILL.md`, and the active repo's skill folder (if any). If a matching `*-mode` skill exists, ask the user (via `show_widget` buttons or a short chat question) unless they already stated update/fresh:

- **Update the existing skill** (default for repeat runs)
- **Start fresh** (ask why before replacing)

In update mode:
- Step 1 mines only history since the skill was last updated.
- Step 2 asks what changed or is missing rather than starting from zero.
- Step 4 edits in place: preserve uncontradicted rules, revise rules with new evidence, add only genuinely new sections.

### 1. Mine authorized history

Search only authorized OpenMausBot history for this user via scoped `session_search` (e.g., `since: "14d"` or `"30d"`) and user memory files. Never read external IDE transcript folders or another bot's private workspace.

Look for recurring patterns across at least 2 separate conversations/tasks:
- **Response preferences:** length, tone, language, format, corrections.
- **Delegation & parallelism:** when to hand off to teammates, use separate threads, or act directly.
- **Verification posture:** what counts as proof, live checks vs unit tests, independent review.
- **Code & prose discipline:** style rules, principles cited, lint/format habits.
- **Process conventions:** worktrees, commit style, PR/MR workflow, approval stops.
- **Meta preferences:** updating skills when mistakes repeat, encoding rules as scripts/lints.

Drop lone one-off signals unless the user explicitly elevates them in step 2.

### 2. Ask the user directly

Mining misses preferences that have not come up yet. Use concise structured choices (`show_widget` with 2–6 clear buttons when picking categories/options, or numbered options in chat) rather than dumping 20 open questions.

Start broad ("Which areas matter most to standardize?"), follow up on the selected areas, and finish with one open question to catch anything missed.

### 3. Cluster findings

Group confirmed signals into only the sections that have non-default rules:
- **Response style**, **Autonomy & stops**, **Understand first**, **Delegation & threads**, **Prose / code discipline**, **Review & verify**, **Process**, **Skills & structure**.

Use **poteto-mode** as a reference for granularity and compactness, not as a template to copy verbatim — the user's rules are their own.

### 4. Draft the skill

Author following `writing-for-agents` and the Agent Skills format:
- **Destination:** a learned skill via `skill_manage`, or `~/.openmausbot/skills-library/skills/<handle>-mode/SKILL.md` (shared across bots once approved & hashed), or the user's chosen git repository skill directory.
- **Frontmatter:** `name: <handle>-mode` and a single-scalar `description` triggering on their handle, `<handle>-mode`, and working in their style — not broad generic keywords like "write code".
- Keep generic working style separate from single-project rules so the mode works across projects.

### 5. Iterate on prose

Apply **unslop** to every line. Show the draft to the user and cut ruthlessly. A mode skill is an operational checklist, not a manual.

### 6. Save and verify

- **In OpenMausBot library / learned skills:** save via `skill_manage` or write the library skill, update its hash in `index.json`, and run any available skill lint check. Keep it disabled by default on other bots until the user asks to assign it.
- **In a git repo:** work in a clean branch/worktree off the repo's default base branch and follow the repo's PR/MR flow once approved.

## Guardrails

- **Don't overfit to one conversation.** Require recurring evidence or explicit user confirmation.
- **Reference, don't inline.** Point to other skills (`unslop`, `no-comments`, `openmausbot-harness`, etc.) by name rather than pasting their rules.
- **Keep sections minimal.** Only include rules that change behavior; drop platitudes like "communicate clearly".
- **Keep it portable.** Write imperatives using "the user" or "the operator" rather than hardcoding a single project or IDE.

## When not to use

- User wants a single task-specific skill or one narrow workflow → author a normal skill directly without mining history.
