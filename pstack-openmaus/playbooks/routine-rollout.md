# Routine rollout

Use this playbook after you design a new routine or propose a change to an existing one. You need `department-scope` and `department-routine-gate`. A proposal, including one from Dr. Eggbot, does not authorize activation.

1. Identify the exact bot and authorized operator, available inputs, output audience, and writable destination. List visible Automations with the native UI or `trigger_info`. Find any other bot or routine covering the same condition or destination. If the view is incomplete, ask the responsible owner before activation.
2. Propose one accountable owner, trigger (or schedule with IANA timezone), end condition, output, required access, and pause or rollback path. For writes, name the stable receipt or idempotency key. Resolve duplicate wakes across bots. A routine's overlap setting applies only to that routine.
3. Dry-run with disposable data and no live writes or sends. Check one useful event against its expected result and one empty event. The empty case must end with `NOTHING NEW` and no attachment. Verify that faults remain visible. Check that a repeat cannot duplicate an approved write, or keep the routine paused. If the skill is off or the test cannot run safely, report the blocker.
4. Show the exact change and proof to the authorized owner. Keep the new routine paused until explicit approval. After approval, use the native controls. Then check the routine's owner, state, timezone, next run, and destination. If they differ from the approved setup, pause using the approved rollback path and report the discrepancy.
