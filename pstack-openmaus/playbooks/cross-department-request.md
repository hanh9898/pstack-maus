# Cross-Department request

Use this to ask a bot in another Department for one authorized result. Requires `department-scope` and `department-handoff`. Do not assume common room membership grants private read or write access.

1. Identify the requester's authority, outcome, receiving Department and intended audience. Use `list_bots` to find the exact reachable recipient. If the current bot is not allowed to send the request, stop and name the eligible owner or Chief who can do so.
2. Give one eligible recipient a brief with the result, proof, deadline or stop condition, and the permitted source and write target. Prefer a versioned artifact the recipient is allowed to read and at most five lines of changed context. If private material is necessary, ask its owner for an approved excerpt rather than forwarding it.
3. For an assignment, use one `coordinate_bots` call and retain the receipt. End the turn after acceptance. A consultation is read-only and not proof of execution. If refused, report the reason; do not route the same request through another bot or room.
4. On return, verify the result and version against the brief. Do not broaden its audience. Ask for focused rework only after the prior assignment settles and the scope is still valid. Return the permitted result or the exact blocker to the requester; record no private content in the room or Board.
