---
name: department-workboard
description: "Track room work and dependencies in the OpenMausBot Board when available, or one status note in the existing thread."
---

# Department workboard

Use Board only for a Team Cloud room where the host offers the Board tools, and only when the request needs separate work items. Otherwise keep one list in the existing thread; do not create a shadow Board.

Each item needs an outcome, one owner, a writable target, proof, and explicit dependencies. Set dependencies on actual room item IDs; a failed or cancelled dependency does not satisfy them. Use `board_add`, `board_list` and `board_update` only when offered to this actor and appropriate to the room. Track existing work rather than creating another item on timeouts or lease changes. A room item must not split itself into more items.

Do not parallelize two writers of the same record; separate their output paths or serialize the write. Where the room or host serializes speaking or execution, respect it. Update the source of truth when awaiting the person, reporting a failure, or attaching proof of completion.
