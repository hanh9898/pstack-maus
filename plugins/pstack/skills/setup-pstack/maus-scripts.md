# pstack scripts on a bot

On OpenMausBot (see the [platform mapping](../poteto-mode/references/maus-tools.md)), the skill importer keeps only each skill's `SKILL.md` and `references/*.md`, so no script arrives with a skill. The package keeps the scripts in a separate folder, `dist/maus/scripts/`, with one subfolder per skill. Copy that folder into the bot's own folder once, and again after each pstack update.

## Where `<pstack-scripts>` is

`<pstack-scripts>` in a skill means `~/.openmausbot/workspaces/<bot>/pstack-scripts/`, where `<bot>` is the bot's id. A script that a skill names as `skills/<skill>/scripts/<file>`, or as `<file>` "under the installed plugin", is `<pstack-scripts>/<skill>/<file>`. For example, the watcher `skills/poteto-mode/scripts/watch-pr/watch-pr` is `<pstack-scripts>/poteto-mode/watch-pr/watch-pr`.

## Install

1. In a checkout of the pstack repository, build the package: `bun tools/maus-package.mjs`.
2. In Git Bash, replace the bot's copy with the new one:

   ```sh
   dest=~/.openmausbot/workspaces/<bot>/pstack-scripts
   rm -rf "$dest" && mkdir -p "$dest" && cp -R dist/maus/scripts/. "$dest/"
   ```

3. Check the copy: `node "$dest/poteto-mode/check-playbooks.mjs" .` prints a line that starts with `No project playbooks to check` or `Every project playbook matches`.

Running step 2 again gives the same result, so repeat it after every update. Do not edit files in the copy: the next install replaces them.

## What each script needs

| Script | Run it with | Needs |
| --- | --- | --- |
| `poteto-mode/check-playbooks.mjs`, `poteto-mode/resume.mjs`, `poteto-mode/worktree-audit.mjs`, `reflect/*.mjs` | `node <pstack-scripts>/<skill>/<file>` | Node, and `git` for `resume.mjs` and `worktree-audit.mjs`. |
| `show-me-your-work/log.sh`, `setup-pstack/*.sh` | `bash <pstack-scripts>/<skill>/<file>` in Git Bash | Git Bash. |
| `poteto-mode/watch-pr/watch-pr`, `poteto-mode/watch-pr/ship-pr` | `bun <pstack-scripts>/poteto-mode/watch-pr/watch-pr` (or `ship-pr`) | Bun and an authenticated `gh`. Install Bun with `scoop install bun`. The first run installs the `commander` package and needs the network. |
| `statechart/statechart.ts` | `node --disable-warning=ExperimentalWarning <pstack-scripts>/statechart/statechart.ts` | Optional. A JDK (Java 11 or later) and `tla2tools.jar`. See below. |

Start each script through `node`, `bun`, or `bash` as the table shows. Windows does not read the `#!` line of a file without an extension, so `watch-pr`, `ship-pr`, and `statechart` do not start on their own outside Git Bash.

## Statechart (optional)

Only the `statechart` skill needs Java. Skip this section unless the person uses it.

1. Install a JDK: `scoop bucket add java`, then `scoop install java/temurin-lts-jdk`.
2. Download `tla2tools.jar` version 1.7.4 from the TLA+ releases on GitHub (`tlaplus/tlaplus`, release `v1.7.4`) into the bot's folder, for example `~/.openmausbot/workspaces/<bot>/tla/tla2tools.jar`. Its SHA-256 is `936a262061c914694dfd669a543be24573c45d5aa0ff20a8b96b23d01e050e88`; check it with `sha256sum`.
3. Run statechart with two variables set: `TLA2TOOLS` to the path of `tla2tools.jar`, and `JAVA` to the `java` binary, as in `TLA2TOOLS=~/.openmausbot/workspaces/<bot>/tla/tla2tools.jar JAVA=java node --disable-warning=ExperimentalWarning <pstack-scripts>/statechart/statechart.ts SPEC.tla`.

Without these variables, statechart tries to install TLC and Java with `mise`, which is not set up on a default Windows install.
