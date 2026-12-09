### Session pickup

**You own the resume point. Read the prior trail, don't redo it.**

1. Locate the prior trail from authorized OpenMausBot sources: the prior thread/message via scoped `session_search`, a workspace resume note, a `show-me-your-work` decision log (`decisions.tsv`), or a pushed branch and PR/MR comments (never read external IDE transcript folders or another bot's private workspace). Read the summary and latest checkpoints first, then trace back only for open decision points. Keep bulk logs out of the main thread (the **principle-guard-the-context-window** skill).
2. Reconstruct operational state: the branch and worktree, what already landed (`git log`, `git diff` against the base), open checklist items, and decisions already made. Treat the prior trail as authoritative input; resist the bias to re-derive it.
3. Diff done vs pending. Compare what shipped against what was planned, name the resume point, and do not re-run prior repros or redo completed work.
4. Route the remaining work to the matching playbook and pick the verdict: continue execution, ship a finished recommendation, ratify or override a prior conclusion, or postmortem a failed run. The pickup playbook ends here; the routed playbook owns the rest.
5. Verify inherited claims against the original goal on the real artifact (the **principle-prove-it-works** skill). A passing prior self-report is not the proof.

**Reply:** where the prior run stopped, what you inherited vs redid (ideally nothing redone), the resume point, and the outcome.
