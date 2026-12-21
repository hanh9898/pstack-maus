---
name: department-routine-gate
description: "Review an OpenMausBot automation for ownership, duplicate wakes and safe activation before enabling it."
---

# Department routine gate

List existing routines for the visible, authorized scope using Automations or `trigger_info`. Pick one owner per result. Use an event trigger when one exists. Otherwise, set an explicit schedule with an IANA timezone. Record cadence, ending condition, where results go, and the pause/undo path.

Check access for every bot named by a multi-bot routine, not just its accountable owner. Cron routines can travel in a Desktop template using the [package routine schema](https://github.com/milind-soni/OpenMausBot/blob/v0.1.213/shared/package-format.ts#L370-L388), not the headless CLI schema. Recreate and approve event routines at the destination. For unattended calls, verify the standing permission for that bot, tool and execution scope. A chat approval is not standing permission.

Before enabling the routine, compare schedules, triggers, and destination identifiers across owners. Scheduler overlap settings protect one routine, not two bots triggered by the same event. For a writable destination, require a stable receipt or idempotency key. Without one, do not claim exactly-once behavior. Inspect one useful event and one empty event with disposable data. For intentionally quiet native runs, the final line is `NOTHING NEW` with no attachment. That format suppresses empty reports, not engine calls or host notices.

Leave new routines paused until an authorized person approves the owner, trigger, and intended access. After the approved change, check the routine's status and next run.
