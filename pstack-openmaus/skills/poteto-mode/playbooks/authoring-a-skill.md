### Authoring or modifying a skill

**You own the skill's voice.**

1. Use your skill-authoring skill: **create-skill** in Cursor (built in), or Anthropic's `skill-creator` elsewhere. With neither, follow the Agent Skills format at agentskills.io.
2. Validate the skill: frontmatter has `name` and `description`, referenced files exist, cross-skill links resolve.
3. Add test cases for structural requirements. Skip tests for subjective requirements.
4. Run **Opening a PR**.

When in doubt, delete. Keep only prose that changes a decision. Give direct instructions. Explain a rule only if it would be unclear without a reason. Match the tone to the scope. Cite types, READMEs, or configuration per the **encode-lessons-in-structure** principle skill. Delegate to other skills by path instead of repeating their instructions. If you keep using a workflow that no skill covers, propose a new skill.

**Reply:** summary of the skill, key design decisions, validation notes.
