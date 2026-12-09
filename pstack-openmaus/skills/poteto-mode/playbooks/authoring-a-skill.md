### Authoring or modifying a skill

**You own the skill's voice.**

1. Follow your OpenMausBot skill-authoring workflow (`writing-for-agents`, `skill_manage` for learned skills, or the shared skills library `~/.openmausbot/skills-library/skills/` with frontmatter and hash validation) and the Agent Skills format. Keep generic skills project-agnostic; put project-specific rules in project-prefixed skills or department instructions.
2. Validate the skill: frontmatter has `name` (matching the directory) and `description`, referenced files exist, cross-skill references resolve, and library hashes are updated.
3. If the rule is structural, add verification checks or test cases. Skip if the rule is purely subjective.
4. Follow **Opening a PR** if the skill lives in a git repository, or report the updated library path and validation result.

When in doubt, delete. Keep only prose that changes a decision. Give direct instructions. Explain a rule only if it would be unclear without a reason. Match the tone to the scope. Cite types, READMEs, or configuration per the **principle-encode-lessons-in-structure** skill. Delegate to other skills by name instead of repeating their instructions. If you keep using a workflow that no skill covers, propose a new skill.

**Reply:** summary of the skill, key design decisions, validation notes.
