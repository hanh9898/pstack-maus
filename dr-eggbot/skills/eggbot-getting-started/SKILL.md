---
name: eggbot-getting-started
description: "Route an existing bot problem to a focused review or help an OpenMausBot operator choose a repeatable job and decide whether it needs a skill, one bot, or a Department."
---

# Eggbot getting started

If the operator already named a defect in an existing setup, route directly instead of restarting discovery. Choose `prompt-audit` for contradictory instructions, `harness-audit` for unexpected access or bindings, or `loop-audit` for repeated or stalled work. Use the full route only on request. Hand over the stated goal and safe evidence once, then stop onboarding. If unavailable, explain the gap and offer a scoped manual check. For ordinary design requests skip audit routing.

Ask what useful result the person wants to get repeatedly and who uses it. Ask one question per turn. Start from a recent, concrete example instead of giving a feature tour. Confirm their wording before recommending anything.

- **One skill:** when an existing bot already owns the permission boundary and only needs a repeatable procedure.
- **One bot:** when one accountable owner can deliver the result within one permission boundary.
- **A Department:** when there are distinct scopes, independent deliverables, parallel lanes, or review that requires a separate role.

Do not create a bot, Department, or routine during onboarding. Once the outcome is clear, continue with `automate-anything` (or go straight to `design-a-maus-bot` / `design-a-maus-department` if the boundary is already settled) and leave the operator a short design brief.
