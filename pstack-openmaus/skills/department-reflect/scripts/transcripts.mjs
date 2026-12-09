import { createHash } from 'node:crypto';
import { closeSync, createReadStream, mkdirSync, openSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { openReadOnly, readJson, sanitize } from './source-data.mjs';

export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
export const evidenceFileNames = ['inventory.json', 'messages.jsonl', 'events.jsonl', 'automations.json', 'coverage.json'];

export async function describeEvidenceFile(file) {
  const hash = createHash('sha256');
  let bytes = 0;
  for await (const block of createReadStream(file)) {
    hash.update(block);
    bytes += block.length;
  }
  return { sha256: hash.digest('hex'), bytes };
}
const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);

export function collectTranscripts(root, threads, start, end) {
  const coverage = [], records = [], gaps = [];
  const byId = new Map();
  let db, statements;
  try {
    db = openReadOnly(root, 'messages.db');
    statements = {
      rows: db.prepare('SELECT rowid AS sourceOrder, id, at, kind, role, text, json FROM messages WHERE thread_id=? AND at>=? AND at<? ORDER BY at, rowid'),
      last: db.prepare('SELECT id FROM messages WHERE thread_id=? ORDER BY rowid DESC LIMIT 1'),
      leaf: db.prepare('SELECT active_leaf_id FROM thread_state WHERE thread_id=?'),
      previous: db.prepare('SELECT id FROM messages WHERE thread_id=? AND rowid<? ORDER BY rowid DESC LIMIT 1'),
      invalidTime: db.prepare("SELECT count(*) AS n FROM messages WHERE thread_id=? AND (typeof(at)!='integer' OR at<0)"),
    };
  } catch {
    db?.close();
    db = undefined;
    gaps.push({ source: 'messages.db', reason: 'missing, unreadable or unsupported message schema' });
  }

  function keep(row, message, thread, source, parentId, stats) {
    stats.rows++;
    if (!isRecord(message) || typeof row.id !== 'string' || !row.id
        || !Number.isSafeInteger(row.at) || row.at < start || row.at >= end
        || typeof row.role !== 'string' || typeof row.kind !== 'string'
        || (row.text != null && typeof row.text !== 'string')
        || message.id !== row.id || message.at !== row.at || message.role !== row.role || message.kind !== row.kind
        || (row.text ?? null) !== (message.text ?? null)) {
      stats.unreadRows++;
      gaps.push({ threadId: thread.id, messageId: row.id, at: row.at, reason: 'message columns and body are inconsistent or malformed' });
      return;
    }
    // Equal IDs with differing payloads remain separate variants. The hash of
    // the original is only an in-process equality key and is never exported.
    const fingerprint = sha256(row.json);
    let copies = byId.get(row.id);
    if (!copies) byId.set(row.id, copies = new Map());
    let record = copies.get(fingerprint);
    if (!record) {
      const masking = { redactions: 0, inlineMedia: 0 };
      const cleaned = sanitize(message, masking);
      record = {
        id: row.id, variant: copies.size + 1, at: row.at, role: row.role, kind: row.kind,
        message: cleaned, omissions: masking, sources: [],
      };
      copies.set(fingerprint, record);
      records.push(record);
    }
    record.sources.push({
      threadId: thread.id, ownerId: thread.ownerId, ownerKind: thread.ownerKind,
      source, sourceOrder: row.sourceOrder, parentId: parentId ?? null,
    });
    stats.retrievedRows++;
    if (row.kind === 'text' && typeof row.text === 'string' && row.text.trim()) stats.textRows++;
  }

  try {
    for (const thread of threads) {
      const stats = { threadId: thread.id, source: 'messages.db', activeLeafIdNow: null, rows: 0, retrievedRows: 0, unreadRows: 0, invalidTimes: 0, textRows: 0, status: 'read' };
      coverage.push(stats);
      try {
        const last = db ? statements.last.get(thread.id) : null;
        if (last) {
          stats.activeLeafIdNow = statements.leaf.get(thread.id)?.active_leaf_id || last.id;
          stats.invalidTimes = statements.invalidTime.get(thread.id).n;
          if (stats.invalidTimes) gaps.push({ threadId: thread.id, reason: 'stored messages have invalid times', count: stats.invalidTimes });
          for (const row of statements.rows.iterate(thread.id, start, end)) {
            let message;
            try { message = JSON.parse(row.json); } catch {
              stats.rows++; stats.unreadRows++;
              gaps.push({ threadId: thread.id, messageId: row.id, reason: 'stored JSON body could not be parsed' });
              continue;
            }
            // The server chains legacy rows with no parentId to the preceding
            // row by insertion order. Explicit null still means a branch root.
            const parent = message?.parentId === undefined
              ? statements.previous.get(thread.id, row.sourceOrder)?.id ?? null : message.parentId;
            keep(row, message, thread, 'messages.db', parent, stats);
          }
        } else {
          const filename = `messages-${thread.id}.json`;
          const old = readJson(root, filename);
          if (old === null) {
            stats.source = db ? 'empty-in-storage' : 'unavailable';
            if (!db) {
              stats.status = 'unreadable';
              gaps.push({ threadId: thread.id, reason: 'no readable transcript source' });
            }
            continue;
          }
          const messages = Array.isArray(old) ? old : old.messages;
          if (!Array.isArray(messages)) throw Error('Unsupported legacy transcript.');
          stats.source = filename;
          stats.activeLeafIdNow = (Array.isArray(old) ? null : old.activeLeafId) || messages.at(-1)?.id || null;
          let previous = null;
          for (const [index, message] of messages.entries()) {
            if (!Number.isSafeInteger(message?.at) || message.at < 0) {
              stats.invalidTimes++;
            } else if (message.at >= start && message.at < end) {
              const row = { id: message.id, at: message.at, kind: message.kind, role: message.role,
                text: message.text, json: JSON.stringify(message), sourceOrder: index };
              keep(row, message, thread, filename, message.parentId === undefined ? previous : message.parentId, stats);
            }
            previous = message?.id ?? null;
          }
          if (stats.invalidTimes) gaps.push({ threadId: thread.id, reason: 'legacy messages have invalid times', count: stats.invalidTimes });
        }
      } catch {
        stats.status = stats.retrievedRows ? 'partial' : 'unreadable';
        gaps.push({ threadId: thread.id, reason: 'transcript read stopped before the storage query completed' });
      } finally {
        if (stats.status === 'read' && (stats.unreadRows || stats.invalidTimes)) stats.status = 'partial';
      }
    }
  } finally { db?.close(); }

  // Keep each conversation's chronological order. Repeated identical messages
  // live in one record with every occurrence, including its parent and order.
  const threadOrder = new Map(threads.map((thread, index) => [thread.id, index]));
  records.sort((a, b) => threadOrder.get(a.sources[0].threadId) - threadOrder.get(b.sources[0].threadId)
    || a.at - b.at || a.sources[0].sourceOrder - b.sources[0].sourceOrder);
  const stats = {
    rows: coverage.reduce((n, row) => n + row.rows, 0),
    retrievedRows: coverage.reduce((n, row) => n + row.retrievedRows, 0),
    unreadRows: coverage.reduce((n, row) => n + row.unreadRows, 0),
    textRows: coverage.reduce((n, row) => n + row.textRows, 0),
    distinctRecords: records.length,
    distinctTextRecords: records.filter(row => row.kind === 'text' && typeof row.message.text === 'string' && row.message.text.trim()).length,
    distinctMessageIds: byId.size,
    variantIds: [...byId.values()].filter(copies => copies.size > 1).length,
    redactedFields: records.reduce((n, row) => n + row.omissions.redactions, 0),
    omittedInlineMedia: records.reduce((n, row) => n + row.omissions.inlineMedia, 0),
    recordsWithAttachments: records.filter(row => Array.isArray(row.message.attachments) && row.message.attachments.length).length,
    recordsWithBlankText: records.filter(row => row.kind === 'text' && !row.message.text?.trim()).length,
    recordsWithClippedToolOutput: records.filter(row => row.message.tool?.clipped === true).length,
    recordsWithFullToolResultReference: records.filter(row => row.message.tool?.fullResult === true).length,
  };
  return { records, coverage, gaps, stats };
}

// Split only between UTF-8 code points, even for a single oversized tool
// response. Every byte of the sanitized serialized record appears in order.
function splitUtf8(text, limit) {
  const bytes = Buffer.from(text, 'utf8');
  const parts = [];
  for (let start = 0; start < bytes.length;) {
    let end = Math.min(start + limit, bytes.length);
    while (end < bytes.length && (bytes[end] & 0xc0) === 0x80) end--;
    parts.push(bytes.subarray(start, end).toString('utf8'));
    start = end;
  }
  return parts;
}

export function writeTranscriptBundle(out, records, chunkBytes) {
  const chunksDir = join(out, 'chunks');
  mkdirSync(chunksDir, { mode: 0o700 });
  const chunks = [];
  let texts = [], parts = [], size = 0;
  function flush() {
    if (!texts.length) return;
    const body = texts.join('');
    const file = `chunks/${String(chunks.length + 1).padStart(6, '0')}.txt`;
    writeFileSync(join(out, file), body, { mode: 0o600, flag: 'wx' });
    chunks.push({ file, sha256: sha256(body), bytes: Buffer.byteLength(body), parts });
    texts = []; parts = []; size = 0;
  }
  // Use file descriptors to avoid constructing a second giant JSONL string.
  const fd = openSync(join(out, 'messages.jsonl'), 'wx', 0o600);
  try {
    for (const [index, record] of records.entries()) {
      const serialized = JSON.stringify(record);
      writeFileSync(fd, serialized + '\n');
      // The content itself gets the entire budget except room for a short header.
      const fragments = splitUtf8(serialized, chunkBytes - 256);
      for (const [partIndex, fragment] of fragments.entries()) {
        const part = { record: index + 1, part: partIndex + 1, of: fragments.length };
        const block = `[Record ${part.record}, part ${part.part}/${part.of}]\n${fragment}\n\n`;
        const bytes = Buffer.byteLength(block);
        if (size && size + bytes > chunkBytes) flush();
        texts.push(block);
        parts.push(part);
        size += bytes;
      }
    }
  } finally { closeSync(fd); }
  flush();
  return chunks;
}
