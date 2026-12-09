// Read the stored OpenMausBot 0.1.200 and legacy inline layouts in an owner-authorized local process.
import { existsSync, lstatSync, readFileSync, realpathSync, createReadStream } from 'node:fs';
import { join, relative, isAbsolute, sep } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createInterface } from 'node:readline';
import { createHash } from 'node:crypto';

const idPattern = /^[A-Za-z0-9_-]{1,128}$/;
const isId = value => typeof value === 'string' && idPattern.test(value);
const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const ownerKey = (kind, id) => `${kind}:${id}`;
const selects = (selection, id) => selection === 'all' || selection.includes(id);
const validTime = value => Number.isSafeInteger(value) && value >= 0;
const inWindow = (at, start, end) => validTime(at) && at >= start && at < end;
const overlaps = (first, last, start, end) => validTime(first) && validTime(last) && first < end && last >= start;

export function validateScope(value) {
  if (!isRecord(value) || typeof value.department !== 'string' || !value.department.trim()
      || !Array.isArray(value.owners) || !value.owners.length) {
    throw Error('A scope needs a department and at least one explicitly authorized owner.');
  }
  const ids = new Set();
  const selection = (v, name) => {
    if (v !== 'all' && (!Array.isArray(v) || !v.every(isId) || new Set(v).size !== v.length)) {
      throw Error(`Invalid ${name} selection: use "all" or a list of explicit IDs.`);
    }
    return v;
  };
  const owners = value.owners.map(owner => {
    if (!isRecord(owner) || !['bot', 'group'].includes(owner.kind) || !isId(owner.id)) {
      throw Error('Invalid scope owner: use kind "bot" or "group" and its exact ID.');
    }
    const key = ownerKey(owner.kind, owner.id);
    if (ids.has(key)) throw Error('Scope has a duplicate owner.');
    ids.add(key);
    if (owner.logs !== undefined && typeof owner.logs !== 'boolean') throw Error('Invalid logs permission.');
    return {
      kind: owner.kind, id: owner.id, threads: selection(owner.threads, 'thread'),
      automations: selection(owner.automations ?? [], 'automation'), logs: owner.logs === true,
    };
  });
  const excludeThreads = value.excludeThreads ?? [];
  if (!Array.isArray(excludeThreads) || !excludeThreads.every(isId) || new Set(excludeThreads).size !== excludeThreads.length) {
    throw Error('excludeThreads must list exact IDs of review conversations to exclude.');
  }
  return { department: value.department, owners, excludeThreads };
}

// Resolve a named source inside the chosen data directory. A linked file outside
// the approved data root is a different source, even if its name looks familiar.
function sourceFile(root, ...parts) {
  const file = join(root, ...parts);
  if (!existsSync(file)) return null;
  const actual = realpathSync(file);
  const rel = relative(root, actual);
  if (!rel || rel === '..' || rel.startsWith('..' + sep)
      || isAbsolute(rel) || !lstatSync(actual).isFile()) throw Error('Source is outside the data directory or not a regular file.');
  return actual;
}

export function readJson(root, ...parts) {
  const file = sourceFile(root, ...parts);
  return file ? JSON.parse(readFileSync(file, 'utf8')) : null;
}

export function openReadOnly(root, name) {
  const file = sourceFile(root, name);
  if (!file) throw Error(`${name} is missing.`);
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    db.exec('PRAGMA query_only = ON; PRAGMA busy_timeout = 5000; BEGIN');
    return db;
  } catch (error) {
    db.close();
    throw error;
  }
}

function registryReader(root) {
  const file = sourceFile(root, 'registry.db');
  if (!file) return { mode: 'json', db: null };
  const db = openReadOnly(root, 'registry.db');
  try {
    const version = db.prepare('PRAGMA user_version').get().user_version;
    const hasMeta = db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='registry_meta'").get();
    let layout = hasMeta ? db.prepare("SELECT value FROM registry_meta WHERE key='layout'").get()?.value : undefined;
    if (layout) {
      try { layout = JSON.parse(layout); } catch { /* legacy plain-string metadata */ }
    }
    if (version > 3 || (layout && !['json', 'rows'].includes(layout))) {
      throw Error('Registry is migrating or uses an unsupported schema.');
    }
    return { mode: version === 3 || layout === 'rows' ? 'rows' : 'json', db };
  } catch (error) {
    db.close();
    throw error;
  }
}

export function readInventory(root, scope) {
  const gaps = [], owners = [], threads = [], excluded = [];
  const grants = new Map(scope.owners.map(owner => [ownerKey(owner.kind, owner.id), owner]));
  const seenOwners = new Set(), seenThreads = new Set();
  const records = [];
  for (const [kind, filename] of [['bot', 'bots.json'], ['group', 'groups.json']]) {
    try {
      const rows = readJson(root, filename);
      if (!Array.isArray(rows)) {
        gaps.push({ source: filename, reason: 'missing or unsupported owner list' });
        continue;
      }
      for (const record of rows) {
        if (!isRecord(record) || !isId(record.id)) {
          gaps.push({ source: filename, reason: 'malformed owner record' });
          continue;
        }
        if (record.section === scope.department) records.push({ kind, record });
      }
    } catch {
      gaps.push({ source: filename, reason: 'unreadable owner list' });
    }
  }

  // JSON carries the authoritative inline tasks until the folder is flipped.
  // Read registry.db only to determine the layout or materialize approved owners.
  let registry = { mode: 'unknown', db: null };
  try { registry = registryReader(root); } catch {
    gaps.push({ source: 'registry.db', reason: 'layout or registry rows could not be verified' });
  }
  try {
    for (const { kind, record } of records) {
      const key = ownerKey(kind, record.id);
      if (seenOwners.has(key)) throw Error('Duplicate owner IDs in the Department registry.');
      seenOwners.add(key);
      const grant = grants.get(key);
      const owner = {
        kind, id: record.id, name: typeof record.name === 'string' ? record.name : record.id,
        access: grant ? 'granted' : 'not-granted',
      };
      owners.push(owner);
      if (!grant) {
        gaps.push({ owner: key, reason: 'owner sources were not authorized' });
        continue;
      }
      if (record.home) {
        gaps.push({ owner: key, reason: 'remote bot has no verified local transcript inventory' });
        owner.access = 'remote';
        continue;
      }
      // Only expose the approved owner's descriptive metadata. Do not export its
      // private workspace, credential configuration or provider resume cursors.
      owner.title = typeof record.title === 'string' ? record.title : undefined;
      owner.description = typeof record.description === 'string' ? record.description : undefined;
      let tasks;
      if (record.threadsIn !== undefined || (!Array.isArray(record.tasks) && registry.mode === 'rows' && !record.dm)) {
        try {
          if (!registry.db || registry.mode !== 'rows') throw Error('Missing authoritative rows.');
          tasks = registry.db.prepare(
            "SELECT thread_id, record FROM threads WHERE owner_kind=? AND owner_id=? AND json_extract(record, '$.deletedAt') IS NULL ORDER BY seq",
          ).all(kind, record.id).map(row => {
            const task = JSON.parse(row.record);
            if (task.threadId !== row.thread_id) throw Error('Inconsistent registry thread ID.');
            return task;
          });
          if (isId(record.threadId) && !tasks.some(task => task.threadId === record.threadId)) {
            gaps.push({ owner: key, reason: 'current thread is absent from the authoritative inventory' });
          }
        } catch {
          gaps.push({ owner: key, reason: 'authoritative thread rows could not be read' });
          continue;
        }
      } else {
        tasks = Array.isArray(record.tasks) ? record.tasks : [];
        // A corrupt disposable registry copy need not hide intact inline rows.
        // Retain the layout gap and do not claim a complete inventory.
        if (!Array.isArray(record.tasks) && !record.dm) {
          gaps.push({ owner: key, reason: 'only a legacy current-thread reference is available' });
        }
        if (isId(record.threadId) && !tasks.some(task => task?.threadId === record.threadId)) {
          if (registry.mode === 'rows' && !record.dm) {
            gaps.push({ owner: key, reason: 'current thread is absent from the authoritative inventory' });
          } else {
            tasks = [...tasks, { threadId: record.threadId, title: record.name }];
          }
        }
      }

      const all = [];
      for (const task of tasks) {
        if (!isRecord(task) || !isId(task.threadId)) {
          gaps.push({ owner: key, reason: 'malformed thread record' });
          continue;
        }
        if (task.deletedAt != null) continue;
        if (seenThreads.has(task.threadId)) throw Error('A thread is registered under multiple records; refusing ambiguous scope.');
        seenThreads.add(task.threadId);
        all.push(task.threadId);
        if (!selects(grant.threads, task.threadId)) continue;
        const item = {
          id: task.threadId, ownerKind: kind, ownerId: record.id,
          title: typeof task.title === 'string' ? task.title : null,
          createdAt: task.createdAt ?? null, archivedAt: task.archivedAt ?? null,
          closedAt: task.closedAt ?? task.closedBy?.at ?? null,
          routineRunId: task.routineRunId ?? null, logsGranted: grant.logs,
        };
        if (scope.excludeThreads.includes(item.id)) {
          excluded.push({ id: item.id, reason: 'review conversation excluded by the supplied scope' });
        } else {
          threads.push(item);
        }
      }
      const withheld = all.filter(id => !selects(grant.threads, id)).length;
      if (withheld) gaps.push({ owner: key, reason: 'some thread bodies were not authorized', count: withheld });
      if (grant.threads !== 'all') {
        for (const id of grant.threads.filter(id => !all.includes(id))) {
          gaps.push({ owner: key, threadId: id, reason: 'approved thread absent from the current inventory' });
        }
      }
    }
  } finally { registry.db?.close(); }

  for (const [key] of grants) {
    if (!seenOwners.has(key)) gaps.push({ owner: key, reason: 'owner not found in the named Department' });
  }
  for (const id of scope.excludeThreads) {
    if (!excluded.some(item => item.id === id)) gaps.push({ threadId: id, reason: 'excluded review thread not found in approved scope' });
  }
  if (!threads.length) gaps.push({ source: 'inventory', reason: 'no approved local conversations were found' });

  return { department: scope.department, owners, threads, excluded, registryLayout: registry.mode, gaps };
}

// Only recognizable credentials and inline binary media are omitted. The
// exported evidence is still private and is never a safe public transcript.
const secretKey = /^(?:authorization|cookie|set[-_]cookie|password|passwd|(?:api|access|private)[-_]?key|(?:access|refresh|auth|bearer)[-_]?token|token|secret|credential)$/i;
const secretTextPatterns = [
  /\bBearer\s+[A-Za-z0-9._~+/=-]{8,}/gi,
  /\bAuthorization["']?\s*[:=]\s*["']?Basic\s+[A-Za-z0-9+/]{4,}={0,2}/gi,
  /\b(?:gh[pousr]_[A-Za-z0-9_]{20,}|glpat-[A-Za-z0-9_-]{16,}|sk-[A-Za-z0-9_-]{20,}|xox[baprs]-[A-Za-z0-9-]{16,}|AIza[A-Za-z0-9_-]{30,}|bak_[A-Za-z0-9_-]{20,})\b/g,
  /(?<![A-Za-z0-9])(?:api[_-]?key|password|passwd|secret|token|authorization)[\"']?\s*[=:]\s*[\"']?[A-Za-z0-9._~+/=-]{8,}/gi,
  /--(?:token|password|passwd|api-key|apikey|secret|auth-token)(?:=|\s+)["']?(?!-)[A-Za-z0-9._~+/=-]+/gi,
  /[a-z][a-z0-9+.-]{0,31}:\/\/[^\s/:@'"]+:[^\s/@'"]+@/gi,
  /https?:\/\/[^\s/"']+\/mcp\/move\/[A-Za-z0-9_-]+/gi,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g,
];

export function sanitize(value, stats = { redactions: 0, inlineMedia: 0 }) {
  if (typeof value === 'string') {
    if (/^data:(?:image|audio|video)\//i.test(value)) {
      stats.inlineMedia++;
      return '[inline media omitted; inspect the source under its own permission]';
    }
    for (const pattern of secretTextPatterns) value = value.replace(pattern, () => {
      stats.redactions++;
      return '[credential redacted]';
    });
    return value;
  }
  if (Array.isArray(value)) return value.map(item => sanitize(item, stats));
  if (!isRecord(value)) return value;
  const masked = Object.create(null);
  for (const [key, child] of Object.entries(value)) {
    if (child == null) { masked[key] = child; continue; }
    if (key === 'png' && typeof child === 'string') {
      stats.inlineMedia++;
      masked[key] = '[inline screen image omitted]';
    } else if (secretKey.test(key)) {
      stats.redactions++;
      masked[key] = '[credential field redacted]';
    } else if (key === 'value' && typeof value.name === 'string' && secretKey.test(value.name)) {
      stats.redactions++;
      masked[key] = '[credential field redacted]';
    } else {
      masked[key] = sanitize(child, stats);
    }
  }
  return masked;
}

async function readLines(file, consume) {
  const input = createReadStream(file, { encoding: 'utf8' });
  try {
    let lineNumber = 0, malformed = 0;
    for await (const line of createInterface({ input, crlfDelay: Infinity })) {
      lineNumber++;
      if (!line.trim()) continue;
      let record;
      try { record = JSON.parse(line); }
      catch { malformed++; continue; }
      if (!isRecord(record) || consume(record, lineNumber) === false) malformed++;
    }
    return { lines: lineNumber, malformed };
  } finally { input.destroy(); }
}

export async function collectLogs(root, threads, start, end, emit) {
  const coverage = [];
  for (const thread of threads) {
    for (const source of ['events', 'native']) {
      const ref = `${source}/${thread.id}.ndjson`;
      const row = { threadId: thread.id, source: ref, status: 'not-granted', inWindow: 0 };
      coverage.push(row);
      if (!thread.logsGranted) continue;
      try {
        const file = sourceFile(root, source, thread.id + '.ndjson');
        if (!file) { row.status = 'missing'; continue; }
        const counts = await readLines(file, (entry, line) => {
          const at = typeof (source === 'events' ? entry.createdAt : entry.at) === 'string'
            ? Date.parse(source === 'events' ? entry.createdAt : entry.at) : NaN;
          if (!validTime(at) || (entry.threadId != null && entry.threadId !== thread.id)) return false;
          if (!inWindow(at, start, end)) return true;
          const event = source === 'events' ? {
            eventId: entry.eventId, type: entry.type, turnId: entry.turnId, itemId: entry.itemId,
            provider: entry.provider, ok: entry.ok, stopReason: entry.stopReason,
            reason: entry.reason, message: entry.type === 'runtime.error' ? entry.message : undefined,
          } : {
            direction: entry.dir, providerSource: entry.source,
            protocolKind: entry.msg?.method ?? entry.msg?.type, hasError: entry.msg?.error != null,
          };
          emit(sanitize({ threadId: thread.id, source: ref, line, at, ...event }));
          row.inWindow++;
          return true;
        });
        Object.assign(row, counts);
        row.status = counts.malformed ? 'partial' : 'read';
      } catch (error) {
        if (error.outputFailure) throw error;
        row.status = 'unreadable';
      }
    }
  }
  return { coverage, limits: 'Log retention, prior rotation and absent files may hide history. Native protocol payloads and runtime raw data are not copied.' };
}

function routineOwners(routine) {
  if (routine.target === 'room-goal') return isId(routine.groupId) ? [{ kind: 'group', id: routine.groupId, lane: routine.id }] : [];
  if (!isId(routine.botId)) return [];
  const ids = [...new Set([routine.botId, ...(Array.isArray(routine.botIds) ? routine.botIds.filter(isId) : [])])];
  return ids.map(id => ({
    kind: 'bot', id,
    lane: id === routine.botId ? routine.id : `${routine.id}:${createHash('sha256').update(id).digest('hex').slice(0, 16)}`,
  }));
}

export async function collectAutomations(root, scope, inventory, start, end, capturedAt) {
  const result = {
    capturedAt, currentDefinitions: [], retainedRuns: [], retainedOccurrences: [],
    gaps: [], limits: 'Current definitions and retained records are not a historical schedule or proof of delivery. A range occurrence may span the review window; do not assign its entire count to that window.',
  };
  const ownerGrants = new Map(scope.owners.filter(grant => inventory.owners.some(owner =>
    owner.kind === grant.kind && owner.id === grant.id && owner.access === 'granted',
  )).map(grant => [ownerKey(grant.kind, grant.id), grant]));
  const permitted = (owner, routineId) => {
    const grant = ownerGrants.get(ownerKey(owner.kind, owner.id));
    return grant && selects(grant.automations, routineId);
  };
  const lanes = new Map();
  const allowLane = (owner, routineId) => {
    const key = ownerKey(owner.kind, owner.id);
    const prev = lanes.get(owner.lane);
    if (!lanes.has(owner.lane)) {
      lanes.set(owner.lane, { owner: key, routineId, allowed: !!permitted(owner, routineId) });
    } else if (!prev || prev.owner !== key || prev.routineId !== routineId) {
      lanes.set(owner.lane, null);
    }
  };
  try {
    const saved = readJson(root, 'routines.json');
    if (!saved || saved.version !== 1 || !Array.isArray(saved.routines) || !Array.isArray(saved.runs)) {
      throw Error('Missing or unsupported routines file.');
    }
    for (const routine of saved.routines) {
      if (!isRecord(routine) || !isId(routine.id)) { result.gaps.push({ source: 'routines.json', reason: 'malformed definition' }); continue; }
      const owners = routineOwners(routine);
      if (!owners.length) {
        result.gaps.push({ source: 'routines.json', reason: 'definition has no verified owner' });
        continue;
      }
      for (const owner of owners) {
        allowLane(owner, routine.id);
        if (!permitted(owner, routine.id)) continue;
        result.currentDefinitions.push(sanitize({
          routineId: routine.id, ownerKind: owner.kind, ownerId: owner.id, lane: owner.lane,
          name: routine.name, prompt: routine.prompt, enabled: routine.enabled, schedule: routine.schedule,
          createdAt: routine.createdAt, updatedAt: routine.updatedAt, nextRunAt: routine.nextRunAt,
        }));
      }
    }
    for (const run of saved.runs) {
      if (!isRecord(run) || !isId(run.routineId)) { result.gaps.push({ source: 'routines.json', reason: 'malformed run' }); continue; }
      const owner = run.target === 'room-goal'
        ? { kind: 'group', id: run.groupId, lane: run.laneId ?? run.routineId }
        : { kind: 'bot', id: run.botId, lane: run.laneId ?? run.routineId };
      if (!isId(owner.id)) {
        result.gaps.push({ source: 'routines.json', reason: 'retained run has no verified owner' });
        continue;
      }
      allowLane(owner, run.routineId);
      if (!permitted(owner, run.routineId)) continue;
      if (![run.scheduledFor, run.startedAt, run.finishedAt].some(at => inWindow(at, start, end))
          && !overlaps(run.startedAt ?? run.scheduledFor, run.finishedAt ?? capturedAt, start, end)) continue;
      // A status stored today may have been reached after the review cutoff.
      result.retainedRuns.push(sanitize({
        id: run.id, routineId: run.routineId, ownerKind: owner.kind, ownerId: owner.id, lane: owner.lane,
        name: run.routineName, scheduledFor: run.scheduledFor, startedAt: run.startedAt,
        finishedAt: run.finishedAt, statusNow: run.status, manual: run.manual,
        threadId: inventory.threads.some(thread => thread.id === run.threadId) ? run.threadId : undefined,
        promptAtRun: run.prompt, output: run.output, attention: run.attention,
        skipped: run.skipped, error: run.error,
        terminalAfterCutoff: validTime(run.finishedAt) && run.finishedAt >= end,
      }));
    }
  } catch {
    result.gaps.push({ source: 'routines.json', reason: 'missing, unreadable or unsupported automation inventory' });
  }

  // A retained occurrence ledger records due work even when no chat was made.
  // Its append stream contains upserts and tombstones, not one row per run.
  const occurrences = new Map(), removedInWindow = new Set();
  let sequence = 0, unmapped = 0;
  try {
    const file = sourceFile(root, 'routines.ledger.jsonl');
    if (!file) throw Error('Occurrence ledger missing.');
    const counts = await readLines(file, (row, line) => {
      if (!Number.isSafeInteger(row.s) || row.s < 0) return false;
      sequence = Math.max(sequence, row.s);
      if (Array.isArray(row.x)) {
        const [laneId, dueAt] = row.x;
        if (row.x.length !== 2 || typeof laneId !== 'string' || !validTime(dueAt)) return false;
        const key = JSON.stringify([laneId, dueAt]);
        const previous = occurrences.get(key)?.occurrence;
        if (lanes.get(laneId)?.allowed && overlaps(dueAt, previous?.lastAt ?? dueAt, start, end)) {
          removedInWindow.add(key);
        }
        occurrences.delete(key);
      } else if (row.o !== undefined) {
        const occurrence = row.o;
        if (!isRecord(occurrence) || typeof occurrence.routineId !== 'string' || !validTime(occurrence.dueAt)
            || !['queued', 'running', 'ran', 'failed', 'missed', 'skipped'].includes(occurrence.state)) return false;
        const lane = lanes.get(occurrence.routineId);
        if (lane?.allowed) {
          const key = JSON.stringify([occurrence.routineId, occurrence.dueAt]);
          occurrences.set(key, { occurrence, lane, line });
          removedInWindow.delete(key);
        }
        else if (lanes.has(occurrence.routineId) && lane === null
            && overlaps(occurrence.dueAt, occurrence.lastAt ?? occurrence.dueAt, start, end)) {
          result.gaps.push({ source: 'routines.ledger.jsonl', reason: 'ambiguous historical lane ownership', line });
        } else if (!lanes.has(occurrence.routineId)
            && overlaps(occurrence.dueAt, occurrence.lastAt ?? occurrence.dueAt, start, end)) {
          unmapped++;
        }
      }
      return true;
    });
    if (counts.malformed) result.gaps.push({ source: 'routines.ledger.jsonl', reason: 'malformed ledger rows', count: counts.malformed });
    if (removedInWindow.size) result.gaps.push({ source: 'routines.ledger.jsonl', reason: 'retained occurrence keys were removed; their due times overlap the review window and their historical outcomes are unavailable', count: removedInWindow.size });
    if (unmapped) result.gaps.push({ source: 'routines.ledger.jsonl', reason: 'some retained ledger rows have no verified owner in the current or retained automation inventory', count: unmapped });
    const mark = readJson(root, 'routines.ledger.mark');
    if (!mark || !Number.isSafeInteger(mark.seq) || mark.seq !== sequence) {
      result.gaps.push({ source: 'routines.ledger.mark', reason: 'ledger sequence could not be reconciled with its mark' });
    }
    for (const { occurrence: o, lane, line } of occurrences.values()) {
      if (!overlaps(o.dueAt, o.lastAt ?? o.dueAt, start, end)) continue;
      result.retainedOccurrences.push(sanitize({
        routineId: lane.routineId, owner: lane.owner, lane: o.routineId, line,
        dueAt: o.dueAt, lastAt: o.lastAt, count: o.count, cut: o.cut, void: o.void,
        stateNow: o.state, reason: o.reason, madeAt: o.madeAt, startedAt: o.startedAt,
        endedAt: o.endedAt, attempts: o.attempts, runIds: o.runIds,
        recordedAfterCutoff: validTime(o.madeAt) && o.madeAt >= end,
        terminalAfterCutoff: validTime(o.endedAt) && o.endedAt >= end,
      }));
    }
  } catch {
    result.gaps.push({ source: 'routines.ledger.jsonl', reason: 'missing or unreadable occurrence history' });
  }
  for (const owner of inventory.owners) {
    if (owner.access !== 'granted') continue;
    const grant = ownerGrants.get(ownerKey(owner.kind, owner.id));
    if (grant?.automations !== 'all') result.gaps.push({ owner: ownerKey(owner.kind, owner.id), reason: 'automation inventory is only partially authorized' });
  }
  return result;
}
