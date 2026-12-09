# Word the prompt

A prompt states the intent and the check for done. The playbook supplies the steps, so a few plain sentences beat a spec.

## Put in

- **The goal.** Say what is wrong or what you want.
- **The done check.** Something that can pass or fail. "Make it better" and a duration are not checks.
- **The proof to show.** Ask for real command output, a screenshot/video of the flow, the stored value, or a before-and-after measurement.
- **What you already know.** A symptom, repro step, log, or link saves a search.
- **Real constraints.** "repro first", "don't change code yet", "zero behavior change", and "stop for review before opening the PR/MR" each change what the bot does.

## Leave out

- **The how.** State what to achieve and leave room for a cleaner path.
- **A long list of skills.** A hand-written sequence drops or reorders steps the playbook keeps. Name a skill only to override one choice.
- **Your theory of the cause** until the bot restates the problem. A stated guess narrows the search.

## Load the context first

- For a noisy report, ask the bot to restate the underlying issue (`in-your-own-words`) before changing anything.
- In a fresh thread, use `recall` to rebuild recent context across threads and live git/forge state.
- Before changing unfamiliar code, use `how` for mechanics and `why` for history.
- Use `teach` to make the case for a choice ("convince me this fixes the root cause, not a symptom").

## Design before the plan

- Never take the first design on a hard problem. Ask for small throwaway prototypes (`prototype` playbook) with evidence before committing.
- Let prototypes answer open questions; don't adversarially review abstract prose where reviewers invent phantom risks.
- For a shared package or API, ask for the README or usage example first, then work back to the code.
- Ask for a multi-phase plan only after the design is settled; each step ends in a check.

## Follow up short

- "do it", "continue", and "keep going until done" are whole prompts once the thread holds the task.
- Start a fresh thread or say "new task" when the subject changes.

## Before stepping away

- State done as executable checks the run can verify on the real artifact.
- Ask for a fresh git worktree off the repo's base branch.
- State clearly what is pre-approved vs what must wait for your review.
- Ask for a `show-me-your-work` decision log to audit when you return.
- Give an explicit exit condition ("if blocked after two fix rounds, stop and write up why").

## Steer in one line

- Restate the goal: "The goal is a repro first — don't edit code yet."
- Name the principle: "Apply prove-it-works — show the real runtime output, not just a green build."
