---
name: department-routine-gate
description: "Review an OpenMausBot automation for ownership, duplicate wakes and safe activation before enabling it."
---

# Department routine gate

List existing routines for the visible, authorized scope using Automations or `trigger_info`. Pick one owner per result and an event when one exists, else an explicitly timed schedule with an IANA timezone. Record cadence, ending condition, where results go, and the pause/undo path.

Compare schedules, triggers and destination identifiers across owners before enabling. Scheduler overlap settings protect one routine, not two bots triggered by the same event. A writable destination needs a stable receipt or idempotency key; otherwise do not claim exactly-once behavior. Inspect one useful event and one empty event with disposable data. For intentionally quiet native runs, the final line is `NOTHING NEW` with no attachment; this suppresses empty reports, not engine calls or host notices.

Leave new routines paused until an authorized person approves the owner, trigger and intended access; read status and next run back after the approved change.
