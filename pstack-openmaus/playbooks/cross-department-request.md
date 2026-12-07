# Cross-Department request

Use this playbook to ask a bot in another Department for one authorized result. You need `department-scope` and `department-handoff`. Sharing a room does not establish permission to read or write private material.

1. Identify the requester's authority, outcome, receiving Department and intended audience. Use `list_bots` to find the exact reachable recipient. If the current bot is not allowed to send the request, stop and name the eligible owner or Chief who can do so.
2. Give one eligible recipient a brief with the result, proof, deadline or stop condition, and the permitted source and write target. Prefer a versioned artifact the recipient is allowed to read and at most five lines of changed context. If private material is necessary, ask its owner for an approved excerpt rather than forwarding it.
3. For an assignment, call `coordinate_bots` once and keep the receipt. End the turn once the assignment is accepted. A consultation is read-only and does not prove that anyone did the work. If the request is refused, report why. Do not route the same request through another bot or room.
4. When the result returns, verify it and its version against the brief. Do not broaden the audience. Before asking for focused rework, confirm that the prior assignment has settled and the scope is still valid. Return the permitted result or exact blocker to the requester. Do not record private content in the room or Board.
