---
name: design-a-maus-bot
description: "Design or review one OpenMausBot bot profile without silently changing it or granting access."
---

# Design a maus bot

Ask whether the operator wants a new bot or an exact diff for an existing bot. Capture its name, one job, anti-jobs, trusted sources, output/evidence, wake rules, and when it escalates. Set the narrowest skills, approvals, model and connector permissions that can satisfy the job. Use a valid single-bot `bot.md` or a profile diff, not Cindy configuration.

Default to design-only. For a new bot, an authorized operator can add the manifest; if using native `create_bot`, the Chief can create a specialist within its own section, and inherited connected apps must be explicitly reviewed first. It does not grant a general Department or Chief assignment. For an existing bot, pin the ID and ask an eligible owner to use the native profile settings or an exact authorized profile proposal. Do not repeat Add as an update. Skills are separately reviewed on the target; do not write a skill to another bot by pretending its local workspace is yours.

After authorized application, read back name, purpose, scope, skills, model, and allowed connectors. Use disposable positive and out-of-scope tasks to verify the two sides. Report any path you could not observe.
