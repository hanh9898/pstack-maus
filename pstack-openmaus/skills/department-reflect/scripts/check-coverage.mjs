#!/usr/bin/env node
// Check reading receipts against the immutable chunk inventory. Receipts are
// the reviewer's attestations, not evidence that a model understood the text.
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { join, relative, isAbsolute, sep } from 'node:path';
import { parseArgs } from 'node:util';
import { sha256, evidenceFileNames, describeEvidenceFile } from './transcripts.mjs';

const help = 'Usage: node check-coverage.mjs --bundle review-dir [--receipts readings.jsonl]\nReceipts: {"file":"chunks/000001.txt","sha256":"<manifest value>","status":"read"} (one JSON object per line).\nExit: 0 every retrieved chunk has a valid read receipt and no detected source gaps; 2 gaps or reading remain; 1 invalid bundle.';

function withinBundle(bundle, filename) {
  const file = realpathSync(join(bundle, filename));
  const rel = relative(bundle, file);
  if (!rel || isAbsolute(rel) || rel === '..' || rel.startsWith('..' + sep)) throw Error('Evidence file outside bundle.');
  return file;
}

async function verify(bundle, receiptsFile) {
  const manifest = JSON.parse(readFileSync(join(bundle, 'manifest.json'), 'utf8'));
  const count = manifest.transcript?.distinctRecords;
  if (manifest.schema !== 1 || !Number.isSafeInteger(count) || count < 0
      || !Array.isArray(manifest.chunks) || !Array.isArray(manifest.transcript.gaps)
      || !Array.isArray(manifest.supportingGaps) || !Array.isArray(manifest.evidenceFiles)) throw Error('Unsupported or incomplete bundle manifest.');
  const names = new Set(), evidenceGaps = [];
  for (const item of manifest.evidenceFiles) {
    if (!evidenceFileNames.includes(item.file) || names.has(item.file)
        || !/^[a-f0-9]{64}$/.test(item.sha256) || !Number.isSafeInteger(item.bytes) || item.bytes < 0) throw Error('Invalid evidence file inventory.');
    names.add(item.file);
    let valid = false;
    try {
      const actual = await describeEvidenceFile(withinBundle(bundle, item.file));
      valid = actual.bytes === item.bytes && actual.sha256 === item.sha256;
    } catch { /* Missing or unreadable evidence. */ }
    if (!valid) evidenceGaps.push({ file: item.file, reason: 'changed, missing or unreadable evidence file' });
  }
  if (names.size !== evidenceFileNames.length) throw Error('Required evidence files absent from manifest.');
  const chunks = new Map(), records = new Map();
  for (const chunk of manifest.chunks) {
    if (typeof chunk.file !== 'string' || !/^chunks\/[0-9]{6,}\.txt$/.test(chunk.file)
        || chunks.has(chunk.file) || !/^[a-f0-9]{64}$/.test(chunk.sha256)
        || !Number.isSafeInteger(chunk.bytes) || chunk.bytes <= 0 || !Array.isArray(chunk.parts) || !chunk.parts.length) {
      throw Error('Invalid chunk inventory.');
    }
    chunks.set(chunk.file, chunk);
    for (const part of chunk.parts) {
      if (!Number.isSafeInteger(part.record) || part.record < 1 || part.record > count
          || !Number.isSafeInteger(part.part) || !Number.isSafeInteger(part.of) || part.part < 1 || part.part > part.of) {
        throw Error('Invalid message-part inventory.');
      }
      const record = records.get(part.record) ?? { of: part.of, parts: new Map() };
      if (record.of !== part.of || record.parts.has(part.part)) throw Error('Duplicate or inconsistent message part.');
      record.parts.set(part.part, chunk.file);
      records.set(part.record, record);
    }
  }
  if (records.size !== count || [...records.values()].some(r => r.parts.size !== r.of)) throw Error('Missing message parts in the manifest.');

  const receipts = new Map(), receiptProblems = [], staleByFile = new Map();
  if (existsSync(receiptsFile)) {
    for (const [index, line] of readFileSync(receiptsFile, 'utf8').split(/\r?\n/).entries()) {
      if (!line.trim()) continue;
      let knownFile;
      try {
        const receipt = JSON.parse(line);
        const chunk = chunks.get(receipt.file);
        if (chunk) knownFile = chunk.file;
        if (!chunk || receipt.sha256 !== chunk.sha256 || !['read', 'partial', 'unreadable'].includes(receipt.status)) throw Error('Receipt does not match inventory.');
        receipts.set(receipt.file, receipt.status);
        staleByFile.delete(receipt.file);
      } catch {
        const problem = { line: index + 1, reason: 'invalid, stale or out-of-scope receipt' };
        if (knownFile) {
          receipts.delete(knownFile);
          staleByFile.set(knownFile, problem);
        } else receiptProblems.push(problem);
      }
    }
  }
  receiptProblems.push(...staleByFile.values());

  const statuses = new Map();
  for (const chunk of chunks.values()) {
    let valid = false;
    try {
      const file = withinBundle(bundle, chunk.file);
      const bytes = readFileSync(file);
      valid = bytes.length === chunk.bytes && sha256(bytes) === chunk.sha256;
    } catch { /* The expected chunk is unavailable. */ }
    statuses.set(chunk.file, valid ? receipts.get(chunk.file) ?? 'unread' : 'changed-or-missing');
  }

  let readRecords = 0, partialRecords = 0;
  for (const record of records.values()) {
    const parts = [...record.parts.values()].map(file => statuses.get(file));
    if (parts.every(status => status === 'read')) readRecords++;
    else if (parts.some(status => status === 'read' || status === 'partial')) partialRecords++;
  }
  const pending = [...statuses].filter(([, status]) => status !== 'read').map(([file, status]) => ({
    file, status, sha256: chunks.get(file).sha256, bytes: chunks.get(file).bytes,
  }));
  const allRetrievedChunksRead = pending.length === 0 && receiptProblems.length === 0;
  const sourceGaps = manifest.transcript.gaps.length + manifest.supportingGaps.length + evidenceGaps.length;
  return {
    state: !allRetrievedChunksRead ? 'needs-reading' : sourceGaps ? 'retrieved-content-read-with-source-gaps' : 'retrieved-content-read',
    allRetrievedChunksRead, chunks: chunks.size, readChunks: chunks.size - pending.length,
    records: count, readRecords, partialRecords, unreadRecords: count - readRecords - partialRecords,
    pending, receiptProblems, transcriptSourceGaps: manifest.transcript.gaps,
    supportingSourceGaps: manifest.supportingGaps,
    evidenceGaps,
    detailedCoverage: manifest.detailedCoverage,
    limits: manifest.limits,
    note: 'Valid receipts account for the retrieved chunks only. Confirm semantic coverage, supporting artifacts, historical access and outcome evidence before reporting.',
  };
}

try {
  const { values: args } = parseArgs({ options: { bundle: { type: 'string' }, receipts: { type: 'string' }, help: { type: 'boolean' } } });
  if (args.help) console.log(help);
  else {
    if (!args.bundle) throw Error('Supply --bundle.');
    const bundle = realpathSync(args.bundle);
    const result = await verify(bundle, args.receipts ?? join(bundle, 'receipts.jsonl'));
    console.log(JSON.stringify(result, null, 2));
    if (result.state !== 'retrieved-content-read') process.exitCode = 2;
  }
} catch (error) {
  console.error(`Coverage failed: ${error.message}`);
  process.exitCode = 1;
}
