---
name: architect
description: "Sketch types, signatures, and module structure before code, then stay in the loop while implementation fills in. Use for /architect, 'architect this', 'design this', or non-trivial work where jumping to code would lock in the wrong shape."
---

# Architect

Before writing code, trace every system the change touches. Sketch two designs that show the types, signatures, and module boundaries. Choose the design with one owner per piece of state, one way to handle each task, and the fewest details callers need to know. If workarounds repeat, redesign instead of adding another patch.

For a large or contested design, compare the tradeoffs and recommend one option. If OpenMausBot offers a review option, use it before coding: run `arena` or get an independent review through `start_thread` or a reviewer teammate.
