# Security

Contact the [pstack-maus repository owner](https://github.com/hanh9898) through a private channel to report a vulnerability. If you do not have a private channel, ask the maintainer how to reach them without sharing vulnerability details. Do not post those details in a public issue, comment, or pull request.

The skill tree, the hooks, the vendored bun scripts under `plugins/pstack/skills/poteto-mode/scripts`, and the CI workflows are all in scope. Anything that makes an agent run a command the user did not intend, exfiltrate a secret, or reach outside the repository it was pointed at counts, as does a supply-chain weakness in how this repository pins and installs its own dependencies. Findings in Claude Code itself belong to Anthropic, and findings in the upstream project this repository syncs from belong upstream.

Security fixes target `main`. There are no maintained older release branches.
