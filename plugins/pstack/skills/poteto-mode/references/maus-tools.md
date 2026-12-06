# OpenMausBot tool mapping for pstack

OpenMausBot runs on the Claude Agent SDK, so most Claude Code tools exist under their own names. This is a skills-only integration: a bot's skills are imported through its skill manager, and no plugin, native bundle, or hook is installed. Check the current session's tool list: a bot's tools can differ from this table. The facts below come from one install on Windows 11 with Git Bash and Windows PowerShell 5.1; a fact marked unknown is not established.

## Tool actions

| pstack / Claude action | OpenMausBot equivalent and boundary |
| --- | --- |
| Read a file (`Read`) | `Read`. |
| Create a file (`Write`) | `Write`. |
| Edit a file (`Edit`) | `Edit`. |
| Find files (`Glob`) | `Glob`. |
| Search contents (`Grep`) | `Grep`. |
| Run a shell command (`Bash`) | `Bash` runs Git Bash; `PowerShell` runs Windows PowerShell 5.1. The OS is Windows, not macOS or Linux. A command stops after 2 minutes unless `timeout` is set, and runs at most 24 hours. |
| Fetch a URL (`WebFetch`) | `WebFetch`, a deferred tool: load it with `ToolSearch` first. |
| Search the web (`WebSearch`) | `WebSearch`, deferred as well. |
| Invoke a skill (`Skill`) | `Skill`, and a person's `/name` loads the skill too. Skills live per bot, flat, one folder at a time. |
| Dispatch a subagent (`Agent` / `Task`) | `Agent`, with `subagent_type` `general-purpose`, `Explore`, or `Plan`. See Subagent policy. |
| Continue or steer a subagent (`SendMessage`) | `SendMessage`, deferred: load it with `ToolSearch` first. |
| Stop a subagent | `TaskStop`, deferred as well. |
| Track tasks (`TaskCreate`, `TaskUpdate`, `TodoWrite`) | None of the three exists. Keep a `todo.md` checklist in the working folder, as poteto-mode's checklist fallback says. |
| Ask the human (`AskUserQuestion`) | `AskUserQuestion` exists, with `ask_user` and button cards. Under Full access, ask only for what only the person can do: a sign-in, a payment, a secret, or their account. Make any other choice, say what you chose, and go on. |
| Wait for shell output | Run the command in the foreground with `timeout`. No sleep loops or polling inside a command. |
| `ScheduleWakeup` / recurring `loop` | No `loop`, `ScheduleWakeup`, or `CronCreate`. See Wake-up. |

## Subagent policy

- `Agent` is present. Its built-in `subagent_type` values are `claude`, `general-purpose`, `Explore`, `Plan`, and `statusline-setup`. A skill's `general-purpose` child is one of these.
- `model` and `effort` are fields of `Agent`; see Model names.
- `run_in_background` is not in the schema. An `Agent` call returns when the child is done, so dispatch independent children in one message to run them side by side.
- `isolation: "worktree"` exists. `readonly` is not among the fields the capabilities check recorded: state a read-only restriction in the brief and report that enforcement is unavailable.
- Nothing installs plugin agents, so `pstack:poteto-agent` and `pstack:comment-sicko` fail as a `subagent_type`. Use `general-purpose` and put the role, task boundary, skill paths, and expected result in the prompt.
- Other bots are reachable with `coordinate_bots`, which assigns work or consults a teammate. The result comes back and resumes the bot, with no polling. Say work given to a teammate is assigned, not done, until its result arrives. A teammate does not share this bot's private skills.

## Wake-up

| Session | Answer |
| --- | --- |
| A `loop` or `ScheduleWakeup` in a chat the person opened | `check_back` sets a time and `wait_until` sets a condition a plain check can see, and both return to the chat. Count a chat the person opened as able to wake itself, through `check_back` for a time and `wait_until` for a condition. |
| A `loop` or `ScheduleWakeup` in a run an automation started | `check_back` and `wait_until` work only on a turn the person started. Count a run an automation started as unable to wake itself. |

An automation (`trigger`) takes a five-field cron with an IANA zone, an interval in minutes, an app event, a webhook link, or "when my usage limit resets". Its instructions must stand alone, since the run does not carry this chat's context. Use one only for an explicit scheduling request.

## Per-skill notes

| Skill | On OpenMausBot |
| --- | --- |
| `setup-pstack` | No hook and no sheet reader is installed. Routing is one standing line in the bot profile (`SOUL.md`) that names `poteto-mode`. Read `pstack-models.md` yourself when a skill asks for a role's model. |
| `reflect` | A bot's skills change through its skill manager (`skills_list` and `skill_manage`), not through a folder, so there is no skills folder to copy an edited skill into. Imported or shared skills change only when the person names them. How a `.claude/skills` copy in a repo reaches the bot is unknown: it is not imported automatically. |
| `swarm` | `Agent` dispatches and waits in one call. Create each worker's worktree before dispatch, or pass `isolation: "worktree"`, and pass its absolute path in the brief. |
| `poteto-mode` | The bot's own reply rules (the person's language, no tool or internal names, answer first, tables for data) and poteto-mode's reply rules overlap and partly conflict. This mapping does not settle which wins; follow a learned skill's required format for a task over either. |

## Claude Code terms

| Claude Code term | On OpenMausBot |
| --- | --- |
| `plugin-dev` | Plugin install, `plugin.json`, and `${CLAUDE_PLUGIN_ROOT}` are missing. Whether `plugin-dev:skill-development` can load as a skill is unknown, so do not rely on it. |
| `<pstack-scripts>` | The bot's copy of pstack's scripts, `~/.openmausbot/workspaces/<bot>/pstack-scripts/`. A script in `skills/<skill>/scripts/` of the installed plugin is in `<pstack-scripts>/<skill>/`. To install the copy and see what each script needs, read [setup-pstack's scripts note](../../setup-pstack/maus-scripts.md). |
| `CLAUDE.md` | The engine reads it when the working folder is a repo that has one. |
| `.claude/skills` | The engine reads a repo's `.claude/skills` as project configuration, but a project skill there is not imported into the bot automatically. |
| `${CLAUDE_CONFIG_DIR:-$HOME/.claude}/projects` | Transcripts are at `~/.claude/projects/<encoded-cwd>/*.jsonl`, where this resolves when `CLAUDE_CONFIG_DIR` is unset. Whether the bot sets it is unknown. |
| `mcp__` | The Claude desktop `mcp__ccd_*` tools are missing. Other `mcp__` tools depend on what the bot has connected. |
| Hooks (`SessionStart`, `hooks.json`) | Missing for skills: an imported skill cannot ship a hook. |

## Model names

OpenMausBot's `Agent` tool takes the Claude aliases `sonnet`, `opus`, `haiku`, and `fable` as `model`, so the tier names in `pstack-models.md` pass through unchanged. `effort` exists on the tool: set it only when the person or a skill asks. Nothing here establishes how the bot's own session model is chosen, so omit `model` for a role the sheet leaves unset.

This skills-only integration has no automatic per-role sheet reader. Read `pstack-models.md` yourself when a skill asks for a role's model.
