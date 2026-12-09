---
name: department-approval-packet
description: "Standardize human approval checkpoints across a Department into one compact, decision-first packet routed through the coordinator, locking irreversible actions to the exact approved version."
---

# Department approval packet

Route human approval requests through one consistent, decision-ready format so a Department never spams the operator with fragmented, verbose, or unactionable asks. Pair with `department-scope` and `department-state-contract`.

## Routing & boundaries

- **Single escalation funnel:** Specialist bots prepare evidence and return it to the coordinator; the coordinator sends the approval packet to the human so duplicate requests cannot collide.
- **Hard pause before irreversible writes:** Publishing official files, opening external PRs/MRs when gated, deploying, deleting data, or sending external messages waits until explicit human approval is recorded.
- **Version lock:** Approval applies only to the exact artifact version (`commit SHA`, brief hash, or draft revision) named in the packet. If the artifact changes materially afterward, request fresh approval.

## Packet format

Open every packet with two decision lines:
1. **Verified state:** current stage, pinned artifact/version, and real checked numbers from the source of truth.
2. **Decision needed:** exact action requested (`Approve brief`, `Pick option`, `Approve publish`) and what happens next upon approval.

Include only the block matching the checkpoint:
- **Scope / Brief approval:** source spec links, deliverable outputs, explicit in-scope vs out-of-scope boundaries, and falsifiable done criteria.
- **Approach / Design approval:** comparison table of at least 2 concrete options (gain, cost/risk, reversibility) plus a single clear recommendation line.
- **Publish / Release approval:** matrix of `Done criterion | Concrete evidence pointer | Status` matched against the approved brief, independent review verdict on the exact head/revision, and before/after visual proof for visible UI or document changes.

Omit play-by-play narration of intermediate steps. Link bulk logs or diffs in workspace files rather than pasting them into the packet.
