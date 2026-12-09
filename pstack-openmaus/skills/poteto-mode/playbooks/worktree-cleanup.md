### Worktree and simulator cleanup

1. **Snapshot and audit.** Record `df -h /`, then run `scripts/worktree-audit.sh [-b <base-ref>] [repo-path]` (**principle-build-the-lever**). Without `-b` it checks `MERGED` against `origin/HEAD`, so pass `-b origin/<branch>` when PRs/MRs target another branch. It reads paths from `git worktree list`, never hand-typed (**principle-encode-lessons-in-structure**), and classifies each worktree by size, age, merge state, uncommitted work, and PR/MR state, then suggests a bucket.
2. **The bucket is advice, not permission.** Active and pinned threads are the real artifact (**principle-prove-it-works**). Check active OpenMausBot threads (`list_threads`, scoped `session_search`) and ask the user about pinned sessions before deleting anything ambiguous. Active runs win over a `safe` bucket suggestion.
3. **Verify usage before deleting.** For any worktree marked `review` or touched recently, check active threads, open PRs/MRs, and running teammates (`list_bots` / `list_threads`) so you never remove a worktree another run is actively using.
4. **Pause on irreversible loss.** `wip:N` is N tracked uncommitted edits. Show the diff and get a decision first, since removing a clean worktree is recoverable from its branch but uncommitted work is gone. `scratch:N` is untracked throwaway, safe to drop only after naming the files. Clean, merged, and confirmed unused worktrees can proceed once confirmed; `wip` and in-use worktrees always pause.
5. **Prune the confirmed set.** Per confirmed path, `git worktree remove --force <path>` (only after explicit user confirmation for destructive removal). If the directory survives on ignored build artifacts, remove it and run `git worktree prune`. Branch refs survive, so no commits are lost. Confirm with `df -h /` and re-list.
6. **Simulators and other reclaimers (only with explicit confirmation).** Simulators (`xcrun simctl delete unavailable`, old runtimes), Xcode `DerivedData`, and package caches (pnpm, uv, brew, yarn, bun) often reclaim the most space. Clear only caches the user approves.

This playbook deletes local state with no code review to catch a slip, so the gates above are the review.

**Reply:** `df -h /` before and after with space reclaimed, the worktrees pruned, and a one-line reason for each held back (in-use by which thread, or uncommitted work).
