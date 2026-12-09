---
name: ketchup
description: "Catch the user up on what changed in this chat since their last message, in plain words and small visuals. List every item waiting on them with what they need to decide it from the reply alone. Use for 'ketchup' or 'catch me up on this chat'."
---

# Ketchup (OpenMausBot)

> **Department scope check:** `ketchup` covers only **this single conversation**. If the user asks to catch up across a multi-bot Department or concurrent teammates/threads, switch to **department-ketchup** (`pstack-openmaus/playbooks/department-executive-ketchup.md`) instead.

Catch the user up on what changed in this chat since the last message they wrote before asking for a catch-up, helping them understand each change — not only where it stands. Then lay out every decision waiting on them so they can decide from your reply alone. Automated notices and teammate/delegated run results are not the user's messages. Assume the user remembers their last message and nothing after it.

Use the **bro** skill's voice, not its task: plain words, short sentences, no jargon, like one person catching up another. Say what changed for the user, not how you did it. Say "the tests pass", not "CI is green". Leave out hashes, file paths, commands, build numbers, and test counts unless the user needs one to act. Call each PR/MR, branch, or teammate by a name the user would know, not an invented label. If a fact needs context to make sense, give the context or leave the fact out.

## Gather what changed

Keep this turn read-only. Make visuals only from what you already have: do not change code, start an app or a job, or post anything externally. Collect your own work since the user's last message, reports returned by teammates or delegated threads, and messages from anyone else in this chat. Check the current state of each PR/MR, CI run, or thread this chat touched. Verify every number you show against its source and note any correction.

An **action item** is a call or step only the user can take: a product choice, an approval, an irreversible action, or access you lack. Include any item still waiting on the user, even one raised earlier. Work you can still do yourself is not an action item. Never invent a call to fill space.

One call can cover many items (such as a set of PRs/MRs awaiting approval). For each item, collect its link, what it changes for users, the evidence behind your pick, its risk, and your recommendation. Write `unknown` for a required fact you do not have; omit any link you do not have.

## Write the reply

Spend words on the calls, not on the backstory. Keep "what happened" under 100 words (excluding visuals), and shorter when less happened. Leave out work that changed nothing for the user. Give each action item about 30 words. Never drop or hide items behind a count or link: the reply alone must be enough to decide.

1. **Opening line:** one short sentence naming what waits on the user, or saying nothing does. If nothing happened and nothing waits on the user, say so and stop.
2. **What happened (visuals first):** embed any screenshots/videos produced (`attach_file` if outside the working folder), then any small diagram explaining a change. Follow with one short bullet per thing the user asked for: what came of it, and whether it is done, still running, failed, or not checked. Write each line as spoken prose ("Search was slow from a missing index", not "Search review: done"). Name bugs found and fixed along the way. Never mark something done that still waits on the user, and do not repeat what action items say. Add at most three short lines below that change what the user knows or must do, then one line naming any remaining work you can do yourself.
3. **Action items:** state the call the user owns (approve, pick, merge) and your recommendation (putting prerequisite or irreversible steps first). Include the number or link of each PR/MR, ticket, or thread involved.
   - **Single item:** one bullet with the call, your pick, user impact, evidence, and risk.
   - **Shared call across items:** state the call and default pick once, then one bullet per item, riskiest first (link + name, user impact, evidence, risk, and item pick only when it differs). Always state risk even when low. Note waiting cost only when more than delay (deadline, data loss).
   - **Choice between options:** list every option weighed with what it gains, what it costs, and current state if any (costs are the risk, so no separate risk line).

## Visuals

A visual is a real picture or native OpenMausBot visual: a captured screenshot or video, a Mermaid diagram, a `show_widget` chart for numbers, or a `show_html` diagram. A Markdown table is not a visual.

Draw a visual when structure is clearer than sentences: how a design works, a PR/MR dependency chain with states, before/after of a fix, or options side by side. Never draw a plain status list, an action-item list, or disconnected boxes. Never duplicate a fact across text and visuals.

Keep each visual readable at a glance: at most 6 boxes, at most 8 words per box, plain human labels. Embed real screenshots/videos inline; if a visible UI change has none, mark its line `No screenshot yet` and describe what changed on screen. Never invent numbers or fabricate screenshots.
