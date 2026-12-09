---
name: create-verification-skill
description: "Generate a project verification skill that drives an app the way a user does — any language, framework, or platform. Use for \"make a verification skill for this repo\", \"make a control skill\", or when a project has no scripted way to prove UI/CLI/service behavior."
---

# Create a verification skill (OpenMausBot)

Every serious project needs a scripted way to drive the real app and prove behavior: launch it, exercise a feature the way a user would, and capture evidence. This skill generates `verify-<app>/` tailored to the repo — stored in the repo's skill folder (e.g., `.devin/skills/verify-<app>/`, `.agents/skills/verify-<app>/`, or wherever the repo already keeps skills) or, when requested for OpenMausBot bots, in `~/.openmausbot/skills-library/skills/verify-<app>/` (with hash registration). Write the skill for the next agent reading it cold mid-task, not for a human tutorial.

## 1. Interview the repo, not the user

Answer these from the codebase and ask the user only what you cannot observe:

- **Surface:** what does a user actually touch? Web UI, CLI/TUI, desktop app, API, mobile app, or library? Pick the primary surface and note the rest.
- **Run:** how does the app start locally? Prefer the repo's documented dev/docker command (package scripts, `Makefile`, `docker-compose`, README). Note ports, env vars, seed data, auth.
- **Drive:** how can an agent drive it programmatically? Existing harnesses first (Playwright/Cypress specs, expect scripts, PTY helpers, curl-able endpoints, OpenMausBot's mounted browser or computer tools). Only then pick a generic recipe (browser tools for web, tmux/PTY for CLI/TUI, HTTP/curl for APIs).
- **Observe:** what evidence can be captured? Screenshots, terminal outputs, response bodies, logs, exit codes, DB rows.
- **Isolate:** can two instances run side by side (separate ports, containers, data dirs)? If not, state it explicitly so a run refuses to clobber a live session.

If the checkout fails to build or start as-is, fix or report that first before generating; a skill written against a broken base teaches wrong steps.

## 2. Generate the skill

Write `<skills>/verify-<app>/SKILL.md` with YAML frontmatter (`name: verify-<app>` and a `description` naming the app, surface, and trigger conditions) and these grounded sections (no placeholders):

- **Launch:** exact startup command from a clean state (including migrations and seed data), exact readiness check (usable state, not just an open port), and teardown. For short-lived CLIs, build once and run each drive in an isolated PTY/tmux session.
- **Doctor:** one read-only health check answering "is this instance worth driving?" — process up, right build/commit, owned port, valid auth.
- **Drive:** concrete commands/selectors from this repo (prefer ARIA labels, test IDs, prompt strings, or API routes over fragile coordinates).
- **Evidence:** what proof to capture and where it is stored. Exercise the real user path (not internal setters), capture both action and resulting state/side effects, and observe dry-runs to confirm what they actually skip.
- **Cleanup:** tear down only instances/containers this run created (never kill unrelated processes by broad name). Keep proof artifacts intact after cleanup.
- **Helpers:** every shipped helper script is executable and its exact invocation is documented in `SKILL.md`.

## 3. Seed the feature map

Create `<skills>/verify-<app>/features/README.md` plus one file per top 3–5 user-facing features following `references/feature-map-example/` (four H2s: `Sub-features`, `How to get to it (user POV)`, `Driving it with <harness>`, `Gotchas`). If seed data lacks a precondition, record the failure in `Gotchas` — never weaken a journey to pass.

## 4. Prove the generated skill before handing it over

Execute the generated skill end to end once: launch, doctor, drive ONE mapped feature, capture evidence, clean up, and confirm the evidence still exists after cleanup. Fix anything that breaks and clean up after failed attempts too. A verification skill never executed is a draft, not a deliverable. If proven in a stand-in (e.g., local container instead of staging), list every setup step the stand-in did that the real target won't.

If installed into `~/.openmausbot/skills-library/skills/`, update `index.json` hash and run skill lint before handing off.

## 5. Offer the maintenance loop

Point the user at **maintain-verification-skill** for keeping the feature map honest as the app evolves.
