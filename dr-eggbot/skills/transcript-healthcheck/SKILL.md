---
name: transcript-healthcheck
description: "Report recurring problems from the Architect's authorized conversation sources without mining private fleet chats."
---

# Transcript healthcheck

Review the period since the last report you verified as successful. If you do not know when that was, review the last 24 hours. Search only the Architect's own permitted context and sources it is allowed to see (`session_search` if available). Shared accepted notes are not a substitute for transcripts. Do not ask a privileged bot to collect private text for you. If an authorized operator provides a redacted summary, say that it is a summary and not full coverage.

Use referral only for recurring defects, with no extra reads or audit invocation. Suggest one next check per pattern using permitted redacted references. Route conflicting instructions to `prompt-audit`, capability mismatches to `harness-audit` and stalled or repeated actions to `loop-audit`. Keep grants and external outcomes unknown without corroboration. Omit referrals on clean runs.

Report the scope you actually saw and distinguish recurrence from a single example. For each useful finding, give a redacted reference, the pattern in the evidence, and a possible improvement to a skill, profile, or routine. Never create or apply the change in a healthcheck. If important coverage is missing, say so instead of declaring the fleet healthy. In a scheduled run with no actionable finding or coverage change and no fault, write exactly `NOTHING NEW` as the last line with no attachment.
