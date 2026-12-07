---
name: department-scope
description: "Check OpenMausBot Department reach, read scope and write authority before work crosses a boundary."
---

# Department scope

Check three things separately: who can receive the request, who can see its sources or result, and who can change the target. A Chief, roster entry or room membership is not proof of all three.

- Identify the requesting person, target bot or Department by its live identity, audience, and exact action. Check visible peers with `list_bots` and honor host reach and Team Rules. Being able to contact a bot does not grant permission to edit the target. If policy requires a Chief, use only a permitted route. If the host denies the action, stop. Do not copy the request through another room, bot, team file, or connector.
- For each bot-to-bot handoff, send only the minimum authorized artifact. Prefer its exact reference or version. Add at most five lines that explain what changed, what decision is needed, and any blocker. Do not copy private transcripts, credentials, or personal memory into shared surfaces. Only the source owner may share a permitted summary, within the audience already authorized to receive it.
- For changes to profiles, shared memory, skills, privileges, or automation, show the exact change and obtain approval from a person authorized for that target before calling a tool that may write. A tool named "propose" can apply immediately and offer Undo. Do not request access for an unrelated operation or treat reach as approval.
- Record missing scope as “not observed” or “not authorized.” Use the single-bot/no-write option or show an authorized person the next action. Never call an endpoint or read a file to bypass host policy.
