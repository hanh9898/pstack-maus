### Authoring or modifying a skill

**You own the skill's voice.**

1. Follow your OpenMausBot skill-authoring workflow (`writing-for-agents`, `skill_manage` for learned skills, or the shared skills library `~/.openmausbot/skills-library/skills/` with frontmatter and hash validation) and the Agent Skills format. Keep generic skills project-agnostic; put project-specific rules in project-prefixed skills or department instructions.
2. Validate the skill: frontmatter has `name` (matching the directory) and `description`, referenced files exist, cross-skill references resolve, and library hashes are updated.
3. Add verification checks or test cases if the rule is structural. Skip if purely subjective.
4. Follow **Opening a PR** if the skill lives in a git repository, or report the updated library path and validation result.

When in doubt, delete. Keep only prose that changes a decision. Tell it to do the thing and skip the reason. Explain only when the rule is confusing without one. Match tone to scope. Point at structural sources (types, READMEs, config) per the **principle-encode-lessons-in-structure** skill. Delegate to other skills by name rather than restating them. A workflow you keep hitting that isn't captured → propose a new skill.

**Reply:** summary of the skill, key design decisions, validation notes.
