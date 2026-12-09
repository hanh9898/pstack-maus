### Opening a PR

Invoked at the end of implementation playbooks (honoring any active department publish approval stop before opening the PR/MR).

Work from a git worktree off the repository's default base branch, and keep unrelated work out of it. Organize into small, landable commits. Strip AI slop from the diff yourself and run `no-comments` before commit.

Follow the repository's PR/MR title and template if defined. Otherwise:
- Title: `type(scope): subject`, naming a real symbol when one carries the change.
- Body: a one-minute briefing under 40 lines with these `##` headings in order, dropping empty ones: `## Why`, `## What changed`, `## Scope`, `## Tradeoffs` (only rejected alternatives a reviewer would otherwise ask about), `## Blast Radius`, `## Verification`.

Stack follow-ups by base branch only when needed. Open PRs/MRs ready (non-draft) using the repository's forge CLI: `gh pr create` (GitHub), `glab mr create` (GitLab), or `origin pr create --status open` (Origin). Opening a PR/MR does not automatically start a babysit loop unless the active department runs one.
