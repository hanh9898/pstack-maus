# pstack-maus

pstack-maus packages pstack workflows for OpenMausBot and includes native plugins for Claude Code, Codex, Pi, GitHub Copilot, Muse, and other harnesses. See [NOTICE.md](NOTICE.md) for upstream sources and [`tools/forks.json`](tools/forks.json) for the changes maintained here.

Tell `poteto-mode` your goal and it will invoke the correct workflow for the task. It keeps your code concise, simple and verified.

For concurrency bugs and invariants that tests cannot reach, `/create-formal-verification-skill` picks the riskiest property in your code, verifies it with a tool that fits, and leaves a project skill the next agent reruns.

## Install

### OpenMausBot

```shell
git clone https://github.com/hanh9898/pstack-maus
cd pstack-maus
bun install --frozen-lockfile
bun tools/maus-package.mjs
```

Put the contents of `dist/maus/` on a GitHub branch the bot can read. In the bot's skill manager, import one folder link at a time (for example, `https://github.com/<owner>/<repo>/tree/<branch>/skills/poteto-mode`). See the [OpenMausBot setup notes](plugins/pstack/skills/setup-pstack/maus.md) for the profile and model sheet, and [script setup](plugins/pstack/skills/setup-pstack/maus-scripts.md) for copying scripts to the bot's workspace.

### Other harnesses: installer from a checkout

```shell
git clone https://github.com/hanh9898/pstack-maus
cd pstack-maus
node installer/bin/open-pstack.mjs
```

The installer needs Node 20 or later. It finds harnesses on your `PATH` and shows a picker. Press Enter to install into the ones it found, or choose others by number or id, then confirm the planned steps. Run the installer from this checkout rather than using a package from npm or Homebrew.

| Option | Effect |
| --- | --- |
| `--only claude,pi` | Install into the named harnesses without the picker. Each section below gives its id. |
| `--yes` | Install into every detected harness without asking. |
| `--dry-run` | Print every step without running or writing anything. |
| `--list` | Show each harness id and whether it was detected. |

The shared `~/.agents/skills` directory (id `skills`) is never chosen by default, because Codex and OpenCode read it as well as their own plugin and would load each skill twice. Choose it for Gemini CLI, Prime Agent, or DeepSeek Harness.

For installs that need a local plugin copy, the installer keeps using `~/.local/share/open-pstack/pstack` (under `XDG_DATA_HOME` if set) so existing shared skill links still work. For Antigravity it stages a copy without `agents/` at `pstack-agy` beside `pstack`. To refresh staged copies and link new shared skills, pull changes in the checkout and rerun the installer. Update native plugins through their harness. See [Install with open-pstack](docs/reference.md#install-with-open-pstack) for uninstalling.

### One harness at a time

<details>
<summary><strong>Claude Code</strong></summary>

Run in Claude Code 2.1.292 or later:

```text
/plugin marketplace add hanh9898/pstack-maus
/plugin install pstack@pstack-maus
```

Claude Code leaves auto-update off for third-party marketplaces, so pstack stays on the version you installed. To turn it on, run `/plugin`, open the **Marketplaces** tab, select `pstack-maus`, and choose **Enable auto-update**. To update once by hand, run `claude plugin update pstack@pstack-maus`.

</details>

<a id="codex"></a>
<details>
<summary><strong>Codex</strong></summary>

Run in your terminal:

```shell
codex plugin marketplace add hanh9898/pstack-maus
codex plugin add pstack@pstack-maus
```

Invoke a skill by typing `$` and its name, such as `$poteto-mode` or `$babysit`, then choosing its entry, which inserts `$pstack:<name>`. `/skills` lists every skill.

</details>

<details>
<summary><strong>Pi</strong></summary>

Run in your terminal, with Pi 1.5.1 or later:

```shell
pi install git:github.com/hanh9898/pstack-maus
```

The package loads the skills and the pstack Pi extension, which adds the subagent, question, and wake-up tools the skills use, plus `/loop` and the routing instruction. Invoke a skill with `/skill:<name>`.

</details>

<details>
<summary><strong>GitHub Copilot</strong></summary>

Run in your terminal:

```shell
copilot plugin marketplace add hanh9898/pstack-maus
copilot plugin install pstack@pstack-maus
```

This installs pstack for the Copilot CLI and the GitHub Copilot app, which share `~/.copilot`. Start a new session afterwards. Copilot ships no default pstack models, so the first skill that needs one runs `setup-pstack` to pick from the models your account lists, and later sessions reuse that choice.

The Copilot build is tested on Copilot CLI 1.0.87 through 1.0.92. On those versions the routing hook's context reaches the session alongside other plugins' session-start context. If a later version keeps only one plugin's context, `setup-pstack` offers a [standing instruction](plugins/pstack/skills/setup-pstack/copilot.md#wire-it-in) for `~/.copilot/copilot-instructions.md` instead. On 1.0.92, once the CLI caches its computer-use experiment assignment, `copilot -p` sessions list no plugin skills and a `skill` call returns "Skill not found". Interactive sessions, the hooks, and the agents are unaffected.

</details>

<details>
<summary><strong>Muse</strong></summary>

Run in your terminal:

```shell
git clone https://github.com/hanh9898/pstack-maus
cd pstack-maus
muse plugins install ./plugins/pstack
muse plugins approve pstack
```

The first command installs the native Muse plugin bundle. The second approves its `SessionStart` hook and agent definitions, which Muse runs only after approval. Start a new session afterwards. Invoke a skill with `/<name>` (for example `/poteto-mode`), which Muse lists for each user-invocable skill.

</details>

<details>
<summary><strong>OMP</strong></summary>

Run in your terminal:

```shell
omp plugin marketplace add hanh9898/pstack-maus
omp plugin install --scope user pstack@pstack-maus
```

Restart OMP after installing, disabling, or uninstalling pstack. OMP 18.16.0 shares one plugin cache across scopes, so an upgrade or removal can affect other installations; inspect their source and scope before changing them. See [OMP issue 16827](https://github.com/can1357/oh-my-pi/issues/16827).

</details>

<details>
<summary><strong>Kimi Code CLI</strong></summary>

Close other Kimi sessions and install the plugin in a fresh Kimi Code CLI session:

```text
/plugins install https://github.com/hanh9898/pstack-maus
/reload
```

To install from a local checkout, use `/plugins install /absolute/path/to/pstack-maus` instead, followed by `/reload`; Kimi copies the whole checkout, including Git metadata and local files, so use a clean, reviewed copy. To update, close other Kimi sessions, reinstall from the same source in a fresh session, and run `/reload`. Invoke a skill as `/skill:pstack:poteto-mode`; see the [Kimi mapping](plugins/pstack/skills/poteto-mode/references/kimi-tools.md) for tool guidance.

`node installer/bin/open-pstack.mjs --only kimi` prints these steps; Kimi installs plugins only from inside a session.

</details>

<details>
<summary><strong>Grok Build</strong></summary>

```shell
git clone https://github.com/hanh9898/pstack-maus
cd pstack-maus
grok plugin install "$PWD/plugins/pstack" --trust
grok plugin enable pstack
```

Start a new session and use `/poteto-mode` to load the skill explicitly. To update a local install, quit Grok sessions, inspect `grok plugin details pstack` and back up any edits in the installed copy, pull the checkout, run `grok plugin uninstall pstack --keep-data`, and repeat the last two commands. If pstack was disabled, disable it again before restarting. `grok plugin update` does not refresh a local install.

</details>

<details>
<summary><strong>MiniMax Code</strong></summary>

For a first install, check that `${MINIMAX_DATA_DIR:-$HOME/.minimax}/plugins/pstack` does not already exist. Then run in your terminal:

```shell
git clone https://github.com/hanh9898/pstack-maus
cd pstack-maus
mkdir -p "${MINIMAX_DATA_DIR:-$HOME/.minimax}/plugins"
cp -R plugins/pstack "${MINIMAX_DATA_DIR:-$HOME/.minimax}/plugins/pstack"
```

MiniMax Code loads each directory under `plugins/` in its data directory as a local plugin, and reads pstack through its Claude Code reader with the skills, agents, and routing hook. `mcode plugin list` shows it as `pstack@local`. To update, record its enabled state, quit every `mcode` process, and move `plugins/pstack` to an unused path outside `plugins/`. Run `git pull` and the `cp` line again. Check `mcode plugin list` and restore the previous enabled state if needed.

</details>

<details>
<summary><strong>OpenCode 2</strong></summary>

Clone the repository, then add the absolute path to `plugins/pstack/opencode` to the existing `plugins` array in `~/.config/opencode/opencode.jsonc`. On Windows, use a path such as `C:/Users/name/pstack-maus/plugins/pstack/opencode`. Restart OpenCode after checkout updates.

Alternatively, install, check, or update the native Git package:

```bash
opencode plugin add 'github:hanh9898/pstack-maus#main'
opencode plugin check 'github:hanh9898/pstack-maus#main'
opencode plugin update 'github:hanh9898/pstack-maus#main'
```

A commit-pinned reference does not advance. If a check immediately after installation reports no package plugins, wait for the server to load it and check again.

If you previously installed pstack skills into `~/.agents/skills`, inspect the links and remove only those pointing to your pstack checkout before using the plugin.

The plugin registers `pstack-` skill IDs, registers the bundled agents as subagents under their Claude Code names, such as `pstack:poteto-agent`, and adds routing in root sessions. If routing is missing, run `opencode api get /api/skill` and check that each `pstack-` path belongs to this plugin. Resolve any conflicting skill before manually invoking that ID. Use `session hook: off` in the OpenCode model sheet to disable routing. To remove the plugin, remove its configured path and restart the service, or use `opencode plugin remove` with the exact Git specifier. OpenCode 1 is unsupported. See the [OpenCode mapping](plugins/pstack/skills/poteto-mode/references/opencode-tools.md).

</details>

<details>
<summary><strong>Antigravity (agy)</strong></summary>

Run in your terminal:

```shell
git clone https://github.com/hanh9898/pstack-maus
cd pstack-maus
stage=$(mktemp -d)
cp -R plugins/pstack "$stage/pstack"
rm -rf "$stage/pstack/agents"
agy plugin install "$stage/pstack"
rm -rf "$stage"
```

This installs the native Antigravity plugin bundle (`skills` and `SessionStart` routing hook) into `~/.gemini/config/plugins/pstack` without `agents/`. Antigravity bills plugin agents at the custom-agent rate ([antigravity-cli#1890](https://github.com/google-antigravity/antigravity-cli/issues/1890)), and [`agy-tools.md`](plugins/pstack/skills/poteto-mode/references/agy-tools.md) routes subagents through built-in `self` and `research` instead.

</details>

<details>
<summary><strong>Vibe</strong></summary>

Run in your terminal:

```shell
git clone https://github.com/hanh9898/pstack-maus
cd pstack-maus
mkdir -p "${VIBE_HOME:-$HOME/.vibe}/plugins"
cp -R plugins/pstack "${VIBE_HOME:-$HOME/.vibe}/plugins/pstack"
cp plugins/pstack/vibe/plugin.json "${VIBE_HOME:-$HOME/.vibe}/plugins/pstack/plugin.json"
cp -R plugins/pstack/vibe/ai.mistral.vibe "${VIBE_HOME:-$HOME/.vibe}/plugins/pstack/ai.mistral.vibe"
```

Vibe's native plugin format needs its manifest at the plugin root, so the two `vibe/` lines copy the Vibe build over the shared tree. The plugin then registers each skill as `pstack:<name>`, adds the poteto-mode mandate at session start, and loads the four bundled agents as subagent configurations. See the [Vibe mapping](plugins/pstack/skills/poteto-mode/references/vibe-tools.md).

Vibe keeps its plugins under `$VIBE_HOME/plugins` when `VIBE_HOME` is set, and under `~/.vibe/plugins` otherwise. Set `VIBE_HOME` to an absolute path or one that starts with `~/`, or with `~\` on Windows. The pstack installer and session-start hook ignore any other relative value, and the installer prints a warning when it does. To update, pull changes and run `node installer/bin/open-pstack.mjs --only vibe` to stage a fresh copy. Run `/reload-plugins` in a session to pick up the change.

</details>

<a id="deepseek-harness"></a>
<details>
<summary><strong>DeepSeek Harness (skills-only)</strong></summary>

Use the [shared skills installation](#other-harnesses) below to link each pstack skill directory into `~/.agents/skills/`, which DSH discovers by default. Ask for `poteto-mode` by name and use the [DSH mapping](plugins/pstack/skills/poteto-mode/references/dsh-tools.md), regardless of the model provider. This skills-only installation adds no native DSH bundle, Pi extension, routing hook, or role sheet.

</details>

<a id="other-harnesses"></a>
<details>
<summary><strong>Other harnesses</strong></summary>

Gemini CLI, Prime Agent, DeepSeek Harness skills-only installs, and skills-only Codex installs read skills from `~/.agents/skills/`. Run in your terminal:

```shell
git clone https://github.com/hanh9898/pstack-maus
cd pstack-maus
mkdir -p ~/.agents/skills
for s in plugins/pstack/skills/*/; do
  target=~/.agents/skills/"$(basename "$s")"
  test -e "$target" || test -L "$target" || ln -s "$(pwd)/$s" "$target"
done
```

To update, run `git pull` in the clone, then run the `for` loop again to link skills added since the last run. These installs have no routing hook, so ask for `poteto-mode` by name or add a standing instruction to the harness's instruction file. See [shared installation](docs/reference.md#shared-skills-installation) for per-harness notes and uninstalling.

</details>

### Configure

pstack provides automatic routing on Claude Code, Codex, GitHub Copilot, Muse, MiniMax Code, Antigravity, Pi, Kimi Code CLI, OMP, and OpenCode 2. The runtimes deliver the instruction at different points: Kimi adds it while the plugin is enabled, OMP adds it before each main-agent turn, and OpenCode adds it at each model step in root sessions. Grok Build exposes a routing hint through a skill description; the model may not follow it. Codex requires hook trust through `/hooks`, and Muse requires `muse plugins approve pstack`. Other harnesses have no automatic routing.

Run `setup-pstack` to turn automatic routing on or off, change model defaults, or set a reasoning effort per role (`arena runners: opus @xhigh, fable @max`). On OMP, the session hook setting applies globally across profiles; on Kimi, enable or disable the plugin to control routing. See the [routing reference](docs/reference.md#automatic-routing).

## Getting started

```text
Use poteto-mode to fix the search filter resetting when I change pages.
```

For a bug, it reproduces the failure, uses `how` and `why` to investigate, delegates the fix, then reruns the failing case. If the fix crosses a function boundary, it brings in `architect` before implementation. You receive the fix and the failing and passing evidence.

A localized bug with a demonstrated cause can use the [focused-fix exception](plugins/pstack/skills/poteto-mode/playbooks/bug-fix.md#focused-fix-exception). One delegate investigates and implements the correction when it preserves existing interfaces and state semantics and has a focused regression check. Reproduction, verification, and required independent review still apply; a small patch alone does not qualify.

[Other playbooks](plugins/pstack/skills/poteto-mode/SKILL.md#playbooks) cover planning, features, refactoring, performance issues, investigations, prototypes, PR maintenance, shipping, and longer projects.

![poteto-mode on Claude Code, Codex, and Pi turns a request into verified work. Choose a playbook, plan and delegate with architect, arena, or swarm, then review and verify with interrogate, tests, and measurements. Project playbooks customize the workflow, and setup-pstack configures the model and reasoning effort per role. Supporting skills include how, why, and unslop.](assets/pstack-overview.png)

## Details

- [Skills and slash commands](docs/reference.md#slash-commands)
- [Runtime setup](docs/reference.md#runtime-support)
- [Models and dependencies](docs/reference.md#configuration-and-dependencies)
- [Maintenance and port scope](docs/reference.md#maintenance)

## Data handling

pstack has no server or telemetry. Anything its skills ask your agent to read, including session transcripts, goes to your model provider. Scripts run locally, and PR tools use your GitHub CLI login.

This port has no automatic agent-diary reporting or diary opt-in setting. For a local decision trail, ask for [`show-me-your-work`](plugins/pstack/skills/show-me-your-work/SKILL.md). Longer or unattended workflows also invoke it. The trail stays uncommitted by default. If the trail is committed and pushed to a shared PR, anyone with access to the PR can read it.

To share feedback, submit a short, manually reviewed report through [GitHub issues](https://github.com/hanh9898/pstack-maus/issues). Include the pstack version, runtime, relevant workflow, and observed result. Remove credentials, customer data, private repository links, and sensitive log or configuration values before posting; share a summary instead of raw transcripts.

## Contributing

Thanks for helping make this port better. Bug reports, documentation fixes, and runtime improvements are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for the checks and where your change belongs. Report vulnerabilities privately as described in [SECURITY.md](SECURITY.md).

## License

This repository is [MIT-licensed](LICENSE). See [NOTICE.md](NOTICE.md), [LICENSE-cursor-team-kit](LICENSE-cursor-team-kit), and [LICENSE-thermos](LICENSE-thermos) for upstream attribution and license terms.
