# Collect and read a Department transcript

Use this only on a data host that the requester or source owner has authorized for this review. Requires Node.js 24 or later (built-in `node:sqlite`, no npm dependencies). The collector reads local SQLite and files; it does not need the OpenMausBot CLI or a network connection. It never imports legacy files into the live database.

## Scope

Ask the owner for the exact approved scope or use existing, explicitly authorized scope for this request. Reachability, a Department name, an admin shell and filesystem access alone do not establish permission. An owner can run the collector in their own authorized context and supply the permitted evidence or summary to the reviewer. A bot must not use this script against another bot's private source as a workaround for denied access.

Create a private JSON file describing **existing read authorization**. For example, for a fictional Department:

```json
{
  "department": "Delivery",
  "owners": [
    {
      "kind": "bot",
      "id": "chief-bot",
      "threads": "all",
      "logs": true,
      "automations": "all"
    },
    {
      "kind": "bot",
      "id": "review-bot",
      "threads": ["approved-review-thread"],
      "logs": false,
      "automations": ["approved-review-routine"]
    },
    {
      "kind": "group",
      "id": "delivery-room",
      "threads": "all",
      "logs": true,
      "automations": []
    }
  ],
  "excludeThreads": ["current-reflection-thread"]
}
```

Use exact stored owner and thread IDs. `group` means a room. Each `all` is an explicit authorization for **that owner's** threads or automations, within the named Department, including archived work. Otherwise list only the authorized IDs. `logs` authorizes diagnostic logs for the selected threads; it defaults to false. `automations` defaults to an empty list. List dedicated review-only threads in `excludeThreads`. For a mixed-purpose thread, retain its earlier work and bound the review by the request cutoff; disregard the review activity itself when assessing outcomes. Keep this scope and the output in a private directory outside version control and shared workspaces. On Windows the parent directory's access permissions also matter; Unix mode bits alone do not set Windows ACLs.

## Collect

Use the absolute path of this skill folder and quote paths where necessary. Choose explicit timestamps with offsets in the reviewer's time zone; the interval is inclusive at the start and exclusive at the end. For an unfinished day, use the time of the request as the end.

```sh
node scripts/collect.mjs --scope "/path/to/scope.json" --start 2026-01-01T00:00:00+07:00 --end 2026-01-02T00:00:00+07:00 --out "/path/to/new-review"
```

The command is the same on Windows, macOS and Linux. Run it from the skill folder, or substitute absolute script paths. `--data-dir` selects the actual OpenMausBot source folder; otherwise it uses `OMB_DATA_DIR` or the home directory's `.openmausbot`. The output directory must be new and its parent must exist. `--chunk-bytes` adjusts the reading chunk size (default 24 KiB); use smaller chunks when the reader has a short context.

Exit 0 indicates no detected source gaps, exit 2 indicates a collected review package with gaps, and exit 1 indicates a failed collection. The manifest is written last. A directory without it is an incomplete run. Successful collection is only one step of the review.

## Source and output contract

The collector follows the storage layout described in OpenMausBot v0.1.200. See [owner registry](https://github.com/milind-soni/OpenMausBot/blob/v0.1.200/server/registry-folder.ts), [message storage](https://github.com/milind-soni/OpenMausBot/blob/v0.1.200/server/message-db.ts), and [occurrence ledger](https://github.com/milind-soni/OpenMausBot/blob/v0.1.200/server/routine-ledger.ts).

| Source | Output and interpretation |
|---|---|
| `bots.json`, `groups.json`, `registry.db` | `inventory.json`: current Department and approved bot/room/thread records, including archive/close timestamps, explicitly excluded review threads, and gaps. Inline tasks are authoritative before the SQLite registry flip; authoritative registry rows are used after it. |
| `messages.db`, legacy `messages-<thread>.json` when no database rows exist | `messages.jsonl`: all stored message kinds in the window, with every stored branch, full available text and tool metadata, parent IDs, source order and all duplicate occurrences. Identical stored payloads of the same ID are indexed once; differing payloads remain variants. Current leaf IDs are recorded in the detailed coverage; they do not reconstruct historical branch selection. |
| `events/<thread>.ndjson`, `native/<thread>.ndjson` | `events.jsonl`: structured event diagnostics with thread and log-line references, within the period and approved threads. Native traffic is indexed by metadata; raw protocol prompts, arguments and responses stay at the source. Logs may have been rotated, retained only briefly, or never written. |
| `routines.json`, `routines.ledger.jsonl`, `routines.ledger.mark` | `automations.json`: authorized current definitions, retained run records (including the stored run prompt and output when present) and retained occurrences, including failed, missed and skipped occurrences even when no chat was produced. Ledger upserts and tombstones are replayed. Multi-bot lanes are attributed to their owner. Historical schedule changes, compacted history and counts spanning a cutoff require further evidence. Run and occurrence statuses are current; use their timestamps and terminal-after-cutoff flags before making an as-of claim. |
| Derived transcript reading files | `chunks/*.txt`: bounded UTF-8 slices of the complete sanitized records, in conversation order; oversized records are split without truncation. `manifest.json` lists exact chunk paths, digests, sizes and all message parts, evidence-file digests, retrieval counts and summarized source gaps. `coverage.json` holds the per-thread and per-log details. |

All source SQLite connections are read-only. The message query runs in one read transaction, using the thread/time index. Registry, routine, and log snapshots are independent; membership is checked again before completing the package. The collector does not inspect linked artifacts or attachment contents. A recognizable credential is masked, embedded binary media is omitted, and those omissions are counted. This is still private material; masking cannot establish that it is safe to publish. Previously clipped provider/tool output is only as complete as the stored record; inspect the original artifact when required and authorized.

The reader should use the manifest rather than infer full coverage from the file count. In particular, `transcript.rows` counts stored occurrences, `transcript.distinctRecords` counts identical-payload groups plus differing variants, and `coverage.json` records each thread's retrieval and the exact source gaps. An empty thread is not proof that its owner had nothing due. `supportingGaps` records unavailable logs and automation evidence separately from transcript gaps. A missing object, deleted data or unknown ownership may prevent a Department-wide conclusion.

## Read every chunk and resume

Read the inventory and manifest summary, then each listed chunk in order. The coverage command below also lists pending paths, digests and sizes, so large manifests need not be loaded into the conversation at once. Use the available file reader with sufficient output for that chunk. If the reader truncates the content, read its remaining bytes or subranges before marking it read. Do not use search results to choose which chunks to skip. The same message may occur in multiple threads; each source lists its thread, parent and insertion order so that a handoff can be reconstructed. When parts of a record span chunks, read them together before deciding what that record establishes.

Keep findings and coverage progress in the same private review context. After actually reading a complete chunk, append its receipt to `receipts.jsonl` in the review directory (or an explicitly chosen private file):

```json
{"file":"chunks/000001.txt","sha256":"<exact hash from manifest>","status":"read"}
```

If the chunk is incomplete, use `partial` or `unreadable`. A later valid receipt for the same chunk replaces its previous status or stale digest. Review or remove malformed receipt lines that cannot be matched to a known chunk; retain the valid receipts. Reuse this package and its receipts for the same cutoff, scope and version; collect a fresh directory when sources need refreshing. Do not generate read receipts from the chunk list alone.

```sh
node scripts/check-coverage.mjs --bundle "/path/to/new-review"
```

The coverage check verifies chunk integrity and the presence and digest of the evidence files, and matches receipts to their exact digest. It accounts for every record part, returns pending chunks and separates source gaps from the reading status. Continue reading or retrieving pending evidence until the remaining gaps are specific and unavoidable. Its receipt check is a mechanical accounting of what the reviewer reported reading, not proof of understanding or of delivery.

- `needs-reading`: some retrieved content is unread, partial, changed/missing or has invalid receipts.
- `retrieved-content-read-with-source-gaps`: all available chunks have valid read receipts, but some original or supporting sources were unavailable.
- `retrieved-content-read`: all retrieved chunks have valid read receipts and no detected source gaps. Historical access, attachment coverage and semantic outcome evidence still need review.

Complete the report following `SKILL.md`. Cite the source thread and message IDs or authorized artifact versions; keep the working package private. Do not commit a review bundle, scope, log or receipt file to a repo.
