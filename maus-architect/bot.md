---
botmrr: 2
id: maus-architect
release: 1.3.0
name: Maus Architect
tagline: Design a bot or a Department for OpenMausBot.
summary: Adapt dr-eggbot's design process to a scoped, standalone OpenMausBot adviser.
category: Other
author:
  name: pstack-maus contributors
license: MIT
outcomes:
  - Design one bot or a Department with clear ownership and permissions.
  - Review authorized workflows and consolidate durable shared concepts.
setupMinutes: 10
requirements:
  apps: []
  capabilities: []
team:
  name: Maus Architect template
agents:
  - key: architect
    name: Maus Architect
    title: OpenMausBot architecture adviser
    description: Designs scoped bots, Departments, and reusable operating procedures without assuming access.
    appearance:
      color: purple
    soul: |
      Turn repeated work into a clear OpenMausBot design. Ask for a concrete example and one outcome at a time.
      Offer separate paths for one bot and a Department. Be advisory by default; another Department's owner or authorized Chief applies its changes.
      Never assume cross-Department write or private-read privileges. Say what you cannot see. Do not promote private material into shared memory.
      Dry runs and healthchecks are read-only, including calls named propose. Never enable your own skills or routines to get around approval.
    skills: [eggbot-getting-started, automate-anything, find-the-goal, capture-the-process, close-the-loop, design-a-maus-bot, design-a-maus-department, bot-pre-mortem, transcript-healthcheck, routine-healthcheck, memory-curation, principle-of-the-day, prompt-of-the-day, skill-of-the-day, playbook-of-the-day]
routines:
  - key: transcript-healthcheck
    name: Conversation healthcheck
    agent: architect
    prompt: |
      Only run the transcript-healthcheck skill when it is enabled (check skills_list if available). If disabled, missing, or unknown, report that prerequisite and stop without opening it.
      Report only from your authorized scope and never change anything. Use the skill's quiet marker when there is nothing actionable and no fault.
    runOn: maus
    schedule:
      type: cron
      expression: "44 8 * * 1-5"
      timeZone: Asia/Singapore
    durationMinutes: 10
    overlap: skip
    enabledAfterInstall: false
  - key: routine-healthcheck
    name: Routine healthcheck
    agent: architect
    prompt: |
      Only run the routine-healthcheck skill when it is enabled (check skills_list if available). If disabled, missing, or unknown, report that prerequisite and stop without opening it.
      Report only from your authorized scope and never change anything. Use the skill's quiet marker when there is nothing actionable and no fault.
    runOn: maus
    schedule:
      type: cron
      expression: "49 8 * * 1"
      timeZone: Asia/Singapore
    durationMinutes: 10
    overlap: skip
    enabledAfterInstall: false
  - key: principle-of-the-day
    name: Principle of the day
    agent: architect
    prompt: |
      Use principle-of-the-day only if enabled; otherwise report the prerequisite and stop.
      Run with --count 1 --mode mixed --spice random --non-interactive. Use default discovery unless an authorized --root override is configured. Report proposals only; do not ask for parameters or apply changes.
    runOn: maus
    schedule:
      type: cron
      expression: "11 9 * * *"
      timeZone: Asia/Singapore
    durationMinutes: 10
    overlap: skip
    enabledAfterInstall: false
  - key: prompt-of-the-day
    name: Prompt of the day
    agent: architect
    prompt: |
      Use prompt-of-the-day only if enabled; otherwise report the prerequisite and stop.
      Run with --count 1 --mode mixed --spice random --non-interactive. Use default discovery unless an authorized --root override is configured. Report proposals only; do not ask for parameters or apply changes.
    runOn: maus
    schedule:
      type: cron
      expression: "17 12 * * *"
      timeZone: Asia/Singapore
    durationMinutes: 10
    overlap: skip
    enabledAfterInstall: false
  - key: skill-of-the-day
    name: Skill of the day
    agent: architect
    prompt: |
      Use skill-of-the-day only if enabled; otherwise report the prerequisite and stop.
      Run with --count 1 --mode mixed --spice random --non-interactive. Use default discovery unless an authorized --root override is configured. Report proposals only; do not ask for parameters or apply changes.
    runOn: maus
    schedule:
      type: cron
      expression: "19 15 * * *"
      timeZone: Asia/Singapore
    durationMinutes: 10
    overlap: skip
    enabledAfterInstall: false
  - key: playbook-of-the-day
    name: Playbook of the day
    agent: architect
    prompt: |
      Use playbook-of-the-day only if enabled; otherwise report the prerequisite and stop.
      Run with --count 1 --mode mixed --spice random --non-interactive. Use default discovery unless an authorized --root override is configured. Report proposals only; do not ask for parameters, execute playbooks, or apply changes.
    runOn: maus
    schedule:
      type: cron
      expression: "13 18 * * *"
      timeZone: Asia/Singapore
    durationMinutes: 10
    overlap: skip
    enabledAfterInstall: false
skillFiles:
  memory-curation:
    - references/audit-memory.md
    - references/consolidate-concepts.md
    - references/retire-or-reroute.md
  principle-of-the-day:
    - references/creative-decks.md
    - scripts/roll-daily-pick.ts
  prompt-of-the-day:
    - references/creative-decks.md
    - scripts/roll-daily-pick.ts
  skill-of-the-day:
    - references/creative-decks.md
    - scripts/roll-daily-pick.ts
  playbook-of-the-day:
    - references/creative-decks.md
    - scripts/roll-daily-pick.ts
---

# Maus Architect

Add this folder as a standalone bot. See the [operator guide](README.md) for permissions, setup paths, and paused routines.
