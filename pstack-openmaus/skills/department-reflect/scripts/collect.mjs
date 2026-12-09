#!/usr/bin/env node
// No OpenMausBot CLI, server mutations, network access or external dependencies.
import { closeSync, mkdirSync, openSync, readFileSync, realpathSync, writeFileSync, writeSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';
import { validateScope, readInventory, collectLogs, collectAutomations, sanitize } from './source-data.mjs';
import { collectTranscripts, writeTranscriptBundle, evidenceFileNames, describeEvidenceFile } from './transcripts.mjs';

const help = `Usage (Node.js 24+):
  node collect.mjs --scope scope.json --start 2026-01-01T00:00:00+07:00 --end 2026-01-02T00:00:00+07:00 --out review-dir
  --data-dir       OpenMausBot data root, defaults to OMB_DATA_DIR or the home directory's .openmausbot.
  --scope          Owner-approved JSON scope. See reader-usage.md.
  --start, --end   ISO timestamps with timezone offsets; inclusive start, exclusive end.
  --out            A new private output directory outside the source data root and any shared repo.
  --chunk-bytes    Maximum UTF-8 bytes per AI reading chunk (default 24576, minimum 4096).
Exit: 0 collected transcript within the supplied scope, 2 source gaps remain, 1 collection failed.
Read manifest.json and the coverage gaps regardless of exit code. A completed collection is not a completed reflection.`;

function parseTime(value, name) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(value)) {
    throw Error(`${name} must be an ISO timestamp with an explicit timezone.`);
  }
  const ms = Date.parse(value);
  const date = Date.parse(value.slice(0, 10) + 'T00:00:00Z');
  if (!Number.isSafeInteger(ms) || !Number.isSafeInteger(date)
      || new Date(date).toISOString().slice(0, 10) !== value.slice(0, 10)) throw Error(`Invalid ${name} timestamp.`);
  return ms;
}

const writeJson = (out, file, value) => writeFileSync(join(out, file), JSON.stringify(value, null, 2) + '\n', { mode: 0o600, flag: 'wx' });

// Keep the human-facing manifest compact for Departments with hundreds of
// empty/inactive threads. The exact source records remain in coverage.json.
function summarizeGaps(gaps) {
  const totals = new Map();
  for (const gap of gaps) {
    const source = gap.source?.split('/')[0] ?? 'transcript-or-owner';
    const key = JSON.stringify([source, gap.reason]);
    const summary = totals.get(key) ?? { source, reason: gap.reason, entries: 0 };
    summary.entries++;
    totals.set(key, summary);
  }
  return [...totals.values()];
}

async function main() {
  const { values: args } = parseArgs({
    options: {
      'data-dir': { type: 'string' }, scope: { type: 'string' }, start: { type: 'string' },
      end: { type: 'string' }, out: { type: 'string' }, 'chunk-bytes': { type: 'string', default: '24576' },
      help: { type: 'boolean' },
    },
  });
  if (args.help) { console.log(help); return; }
  if (!args.scope || !args.out) throw Error('Supply --scope and --out. Use --help for usage.');
  const start = parseTime(args.start, '--start'), end = parseTime(args.end, '--end');
  if (start >= end) throw Error('Start must precede the exclusive end.');
  const capturedAt = Date.now();
  if (end > capturedAt) throw Error('End must be at or before the collection time; use the request cutoff for an ongoing day.');
  const chunkBytes = Number(args['chunk-bytes']);
  if (!Number.isSafeInteger(chunkBytes) || chunkBytes < 4096 || chunkBytes > 256 * 1024) {
    throw Error('--chunk-bytes must be an integer between 4096 and 262144.');
  }
  const scope = validateScope(JSON.parse(readFileSync(args.scope, 'utf8')));
  const root = realpathSync(args['data-dir'] ?? (process.env.OMB_DATA_DIR || join(homedir(), '.openmausbot')));
  const candidate = resolve(args.out);
  const parent = realpathSync(dirname(candidate));
  const out = join(parent, basename(candidate));
  const rel = relative(root, out);
  if (!rel || (!isAbsolute(rel) && rel !== '..' && !rel.startsWith('..' + sep))) {
    throw Error('Output must be outside the OpenMausBot data directory.');
  }

  const inventory = readInventory(root, scope);
  const transcripts = collectTranscripts(root, inventory.threads, start, end);
  mkdirSync(out, { mode: 0o700 });
  writeJson(out, 'inventory.json', sanitize(inventory));
  const chunks = writeTranscriptBundle(out, transcripts.records, chunkBytes);
  // Diagnostic logs are indexed locally but raw engine traffic, prompts and
  // binary payloads are not copied to the review package.
  const fd = openSync(join(out, 'events.jsonl'), 'wx', 0o600);
  let logs;
  try {
    logs = await collectLogs(root, inventory.threads, start, end, row => {
      try { writeSync(fd, JSON.stringify(row) + '\n'); }
      catch (error) { error.outputFailure = true; throw error; }
    });
  } finally { closeSync(fd); }
  const automations = await collectAutomations(root, scope, inventory, start, end, capturedAt);
  writeJson(out, 'automations.json', automations);

  // An owner-side snapshot spans independently stored files. Reconcile the
  // authorization mapping after reading; never imply a historical roster.
  const lastInventory = readInventory(root, scope);
  const stableMapping = i => JSON.stringify({
    owners: i.owners.map(o => [o.kind, o.id, o.access]).sort(),
    threads: i.threads.map(t => [t.id, t.ownerId, t.ownerKind]).sort(),
    excluded: i.excluded.map(t => t.id).sort(),
  });
  if (stableMapping(inventory) !== stableMapping(lastInventory)) {
    inventory.gaps.push({ source: 'inventory', reason: 'owner or thread membership changed during collection; review the scope again' });
    // Do not publish a finished manifest for an unsettled authorization mapping.
    throw Error('Department membership changed during collection. The output is incomplete; collect again with a current approved scope.');
  }

  const transcriptGaps = [...inventory.gaps, ...transcripts.gaps];
  const supportingGaps = [
    ...automations.gaps,
    ...logs.coverage.filter(row => row.status !== 'read').map(row => ({ threadId: row.threadId, source: row.source, reason: row.status })),
  ];
  writeJson(out, 'coverage.json', {
    transcript: transcripts.coverage,
    logs: logs.coverage,
    transcriptGaps,
    supportingGaps,
  });
  const evidenceFiles = [];
  for (const file of evidenceFileNames) evidenceFiles.push({ file, ...await describeEvidenceFile(join(out, file)) });
  const manifest = {
    schema: 1, department: scope.department,
    window: { start: args.start, end: args.end, startMs: start, endMs: end },
    capturedAt, finishedAt: Date.now(),
    scope: 'Current authorized membership and all stored message branches. Not a historical roster.',
    transcript: {
      ...transcripts.stats, gaps: summarizeGaps(transcriptGaps),
      retrievedWithoutDetectedGaps: transcriptGaps.length === 0,
    },
    inventory: { owners: inventory.owners.length, threads: inventory.threads.length,
      threadsWithMessages: transcripts.coverage.filter(row => row.rows).length, excluded: inventory.excluded.length },
    logs: {
      indexed: logs.coverage.reduce((n, row) => n + row.inWindow, 0),
      limits: logs.limits,
    },
    automations: {
      definitions: automations.currentDefinitions.length, runs: automations.retainedRuns.length,
      occurrences: automations.retainedOccurrences.length, gaps: summarizeGaps(automations.gaps),
    },
    supportingGaps: summarizeGaps(supportingGaps),
    detailedCoverage: 'coverage.json',
    evidenceFiles,
    chunks,
    limits: [
      'Sources are read-only snapshots taken at different times. Deleted, purged, expired and unapproved material is outside retrieval.',
      'Message variants and current branch pointers do not establish which branch was active at a past cutoff.',
      'Recognizable credentials and inline binary media are masked. Attachments are references only; inspect permitted artifacts separately.',
      'Runtime logs and native metadata may be incomplete. Automation definitions are current; the occurrence ledger is retained history.',
      'This manifest measures collection, not reading by the model or outcomes received by the user.',
    ],
  };
  // Last file is the completion marker. An interrupted collection cannot be
  // confused with a usable review package.
  writeJson(out, 'manifest.json', manifest);
  console.log(JSON.stringify({
    out, threads: inventory.threads.length, rows: transcripts.stats.rows,
    distinctRecords: transcripts.stats.distinctRecords, chunks: chunks.length,
    transcriptGaps: transcriptGaps.length, supportingGaps: supportingGaps.length,
  }, null, 2));
  if (transcriptGaps.length || supportingGaps.length) process.exitCode = 2;
}

try { await main(); } catch (error) {
  console.error(`Collection failed: ${error.message}`);
  process.exitCode = 1;
}
