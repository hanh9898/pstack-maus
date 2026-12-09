import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const scripts = join(dirname(fileURLToPath(import.meta.url)), '..', 'pstack-openmaus', 'skills', 'department-reflect', 'scripts');
const startISO = '2025-01-02T00:00:00+07:00', endISO = '2025-01-03T00:00:00+07:00';
const start = Date.parse(startISO), end = Date.parse(endISO);
const digest = value => createHash('sha256').update(value).digest('hex');
const json = (file, value) => writeFileSync(file, JSON.stringify(value));
const readJson = file => JSON.parse(readFileSync(file, 'utf8'));
const readRows = file => readFileSync(file, 'utf8').split(/\r?\n/).filter(Boolean).map(JSON.parse);
const writeRows = (file, rows) => writeFileSync(file, rows.map(row => JSON.stringify(row)).join('\n') + (rows.length ? '\n' : ''));
const task = (threadId, fields = {}) => ({ threadId, title: 'Work ' + threadId, createdAt: start - 1000, ...fields });
const owner = (id, tasks, section = 'Delivery') => ({ id, name: 'Role ' + id, section, threadId: tasks[0]?.threadId, tasks });
const grant = (id, kind = 'bot', threads = 'all', logs = true, automations = 'all') => ({ id, kind, threads, logs, automations });
const line = (id, at, text, rest = {}) => ({ id, at, text, role: 'bot', kind: 'text', parentId: null, ...rest });

function command(script, args) {
  const result = spawnSync(process.execPath, [join(scripts, script), ...args], { encoding: 'utf8', timeout: 30_000, maxBuffer: 16 * 1024 * 1024 });
  assert.ifError(result.error);
  if (result.status === 1) return { status: result.status, error: result.stderr };
  assert.ok([0, 2].includes(result.status), result.stderr);
  return { status: result.status, result: JSON.parse(result.stdout) };
}

function sandbox(t) {
  const base = mkdtempSync(join(tmpdir(), 'reflect-fixture-'));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const root = join(base, 'data'), out = join(base, 'review'), scope = join(base, 'scope.json');
  mkdirSync(root);
  mkdirSync(join(root, 'events'));
  mkdirSync(join(root, 'native'));
  json(join(root, 'bots.json'), []);
  json(join(root, 'groups.json'), []);
  json(join(root, 'routines.json'), { version: 1, routines: [], runs: [] });
  writeRows(join(root, 'routines.ledger.jsonl'), [{ v: 1, s: 0 }]);
  json(join(root, 'routines.ledger.mark'), { v: 1, seq: 0, at: end });
  const db = new DatabaseSync(join(root, 'messages.db'));
  db.exec(`CREATE TABLE messages (thread_id TEXT NOT NULL, id TEXT NOT NULL, at INTEGER NOT NULL,
    role TEXT NOT NULL, kind TEXT NOT NULL, text TEXT, json TEXT NOT NULL, PRIMARY KEY(thread_id,id));
    CREATE INDEX messages_thread_at ON messages(thread_id,at);
    CREATE TABLE thread_state(thread_id TEXT PRIMARY KEY, active_leaf_id TEXT);`);
  const insert = db.prepare('INSERT INTO messages VALUES (?,?,?,?,?,?,?)');
  const put = (tid, msg, raw = JSON.stringify(msg)) => insert.run(tid, msg.id, msg.at, msg.role, msg.kind, msg.text ?? null, raw);
  const logs = ids => {
    for (const id of ids) {
      writeRows(join(root, 'events', id + '.ndjson'), []);
      writeRows(join(root, 'native', id + '.ndjson'), []);
    }
  };
  const collect = (overrides = []) => command('collect.mjs', ['--data-dir', root, '--scope', scope, '--start', startISO, '--end', endISO,
    '--out', out, '--chunk-bytes', '4096', ...overrides]);
  return { base, root, out, scope, db, put, logs, collect };
}

function registry(root, version, records) {
  const db = new DatabaseSync(join(root, 'registry.db'));
  db.exec(`PRAGMA user_version=${version}; CREATE TABLE registry_meta(key TEXT PRIMARY KEY,value TEXT);
    CREATE TABLE threads(thread_id TEXT PRIMARY KEY, owner_kind TEXT, owner_id TEXT, seq INTEGER, record TEXT);`);
  db.prepare('INSERT INTO registry_meta VALUES (?,?)').run('layout', version === 3 ? '"rows"' : '"json"');
  for (const [ownerKind, ownerId, record, sequence] of records) {
    db.prepare('INSERT INTO threads VALUES (?,?,?,?,?)').run(record.threadId, ownerKind, ownerId, sequence, JSON.stringify(record));
  }
  db.close();
}

function reconstructChunks(out, manifest) {
  const reconstructed = new Map();
  for (const chunk of manifest.chunks) {
    const contents = readFileSync(join(out, chunk.file), 'utf8');
    assert.equal(digest(contents), chunk.sha256);
    assert.ok(Buffer.byteLength(contents) <= 4096);
    // Chunk blocks are verbatim slices. Parse their headers at line boundaries
    // (JSON serialization inside the block escapes original newlines).
    const blocks = [...contents.matchAll(/^\[Record (\d+), part (\d+)\/(\d+)\]\n([^\n]*)\n\n/gm)];
    assert.equal(blocks.length, chunk.parts.length);
    for (const [i, block] of blocks.entries()) {
      const part = chunk.parts[i];
      assert.deepEqual([Number(block[1]), Number(block[2]), Number(block[3])], [part.record, part.part, part.of]);
      const fragments = reconstructed.get(part.record) ?? [];
      assert.equal(fragments.length + 1, part.part);
      fragments.push(block[4]);
      reconstructed.set(part.record, fragments);
    }
  }
  return [...reconstructed.values()].map(parts => JSON.parse(parts.join('')));
}

test('entire approved period, all branches, old rows, rooms, long records and runless occurrences', t => {
  const f = sandbox(t);
  json(join(f.root, 'bots.json'), [
    owner('chief', [task('work'), task('fork', { archivedAt: end }), task('legacy'), task('bulk'), task('reflect')]),
    owner('quality', [task('quality-work')]),
    owner('outside', [task('outside-thread')], 'Other Department'),
  ]);
  json(join(f.root, 'groups.json'), [owner('room', [task('room-thread')])]);
  // Before the flip, stale registry rows must never replace the JSON inventory.
  registry(f.root, 2, [['bot', 'chief', task('outside-thread'), 0]]);
  json(f.scope, { department: 'Delivery', owners: [grant('chief'), grant('quality'), grant('room', 'group')], excludeThreads: ['reflect'] });

  const long = '資料 😃 kiểm tra '.repeat(6000); // far beyond the old CLI's text cap
  const shared = line('shared-receipt', start + 10, 'Handoff received');
  f.put('work', line('before', start - 1, 'BEFORE_WINDOW'));
  f.put('work', line('root', start, 'At start', { role: 'user' }));
  f.put('work', line('first-branch', start + 1, 'Earlier branch', { parentId: 'root' }));
  f.put('work', line('second-branch', start + 2, 'New branch', { parentId: 'root' }));
  f.put('work', shared);
  f.put('fork', shared);
  f.put('work', line('variant-id', start + 11, 'Original body'));
  f.put('fork', line('variant-id', start + 11, 'Edited body'));
  f.put('work', line('long', start + 12, long));
  f.put('work', line('activity', start + 13, null, { kind: 'activity', tool: { name: 'test', ok: false, output: 'Stored diagnostic', clipped: true, fullResult: true } }));
  f.put('work', line('screen', start + 14, null, { kind: 'screen', png: 'RAW_SCREEN_BYTES' }));
  f.put('work', line('credential', start + 15, 'Authorization: Bearer exampleSyntheticCredential0123456789',
    { tool: { name: 'example', authorization: 'SYNTHETIC_SECRET_FIELD' }, attachments: [{ name: 'report.txt', path: '/unopened-artifact' }] }));
  f.put('work', line('at-end', end, 'AFTER_WINDOW'));
  f.put('reflect', line('review-line', start + 20, 'CURRENT_REVIEW'));
  f.put('outside-thread', line('unauthorized', start + 20, 'OUTSIDE_DEPARTMENT'));
  f.put('quality-work', line('qa-line', start + 21, 'QA output'));
  f.put('room-thread', line('room-message', start + 22, 'Room output'));
  f.db.prepare('INSERT INTO thread_state VALUES (?,?)').run('work', 'second-branch');
  f.db.exec('BEGIN');
  for (let i = 0; i < 2105; i++) f.put('bulk', line('bulk-' + i, start + 100 + i, 'Bulk message ' + i));
  f.db.exec('COMMIT');
  f.db.close();

  json(join(f.root, 'messages-legacy.json'), {
    messages: [line('legacy-parent', start - 20, 'Before period'),
      { ...line('legacy-child', start + 30, 'Legacy archived data'), parentId: undefined }],
    activeLeafId: 'legacy-child',
  });
  f.logs(['work', 'fork', 'legacy', 'bulk', 'quality-work', 'room-thread']);
  writeRows(join(f.root, 'events', 'work.ndjson'), [
    { eventId: 'before', threadId: 'work', createdAt: new Date(start - 1).toISOString(), type: 'turn.started' },
    { eventId: 'failed', threadId: 'work', createdAt: new Date(start + 19).toISOString(), type: 'turn.completed', ok: false, raw: { payload: 'RAW_PROVIDER_PAYLOAD' } },
  ]);
  writeRows(join(f.root, 'native', 'work.ndjson'), [
    { at: new Date(start + 20).toISOString(), dir: 'out', source: 'test.provider', msg: { method: 'turn/start', params: { prompt: 'RAW_NATIVE_PROMPT' } } },
  ]);

  const lane = bot => 'nightly:' + digest(bot).slice(0, 16);
  const occurrence = (routineId, dueAt, state) => ({ routineId, dueAt, state, madeAt: dueAt + 50, attempts: 0, runIds: [] });
  json(join(f.root, 'routines.json'), {
    version: 1,
    routines: [
      { id: 'nightly', name: 'Nightly check', target: 'bot', botId: 'chief', botIds: ['chief', 'quality', 'outside'], enabled: true,
        prompt: 'Review and produce a report', schedule: { kind: 'cron', cron: '0 9 * * *', timezone: 'UTC' }, createdAt: start - 5000, updatedAt: start - 4000 },
    ],
    runs: [{ id: 'late-run', routineId: 'nightly', routineName: 'Nightly check', botId: 'chief', target: 'bot', scheduledFor: end - 100,
      startedAt: end - 90, finishedAt: end + 50, status: 'completed', prompt: 'Rule in force during the run', output: 'Report prepared after cutoff' },
      { id: 'outside-run', routineId: 'nightly', botId: 'outside', laneId: lane('outside'), scheduledFor: start + 10, status: 'failed', error: 'OUTSIDE_RUN_BODY' }],
  });
  writeRows(join(f.root, 'routines.ledger.jsonl'), [
    { v: 1, s: 0 },
    { s: 1, o: occurrence('nightly', start + 100, 'queued') },
    { s: 2, o: occurrence('nightly', start + 100, 'missed') },
    { s: 3, o: occurrence('nightly', start - 200, 'skipped') },
    { s: 4, x: ['nightly', start - 200] },
    { s: 5, o: occurrence(lane('quality'), start + 300, 'failed') },
    { s: 6, o: occurrence(lane('outside'), start + 400, 'failed') },
    { s: 7, o: { ...occurrence('nightly', end - 100, 'ran'), endedAt: end + 50, runIds: ['late-run'] } },
  ]);
  json(join(f.root, 'routines.ledger.mark'), { v: 1, seq: 7, at: end + 50 });

  const before = ['messages.db', 'bots.json', 'groups.json', 'registry.db', 'routines.json', 'routines.ledger.jsonl', 'messages-legacy.json']
    .map(name => [name, digest(readFileSync(join(f.root, name)))]);
  const result = f.collect();
  assert.equal(result.status, 0, result.error);
  for (const [name, hash] of before) assert.equal(digest(readFileSync(join(f.root, name))), hash);
  const m = readJson(join(f.out, 'manifest.json'));
  const coverage = readJson(join(f.out, 'coverage.json'));
  const inventory = readJson(join(f.out, 'inventory.json'));
  const rows = readRows(join(f.out, 'messages.jsonl'));
  assert.equal(m.inventory.threads, 6);
  assert.equal(m.transcript.retrievedWithoutDetectedGaps, true);
  assert.equal(m.transcript.rows, rows.length + 1);
  assert.equal(m.transcript.variantIds, 1);
  assert.equal(m.transcript.recordsWithClippedToolOutput, 1);
  assert.equal(m.transcript.recordsWithFullToolResultReference, 1);
  assert.equal(m.transcript.omittedInlineMedia, 1);
  assert.ok(m.transcript.redactedFields > 0);
  assert.equal(rows.filter(r => r.id.startsWith('bulk-')).length, 2105);
  assert.equal(rows.find(r => r.id === 'long').message.text, long);
  assert.equal(rows.find(r => r.id === 'shared-receipt').sources.length, 2);
  assert.equal(rows.filter(r => r.id === 'variant-id').length, 2);
  assert.equal(rows.find(r => r.id === 'legacy-child').sources[0].parentId, 'legacy-parent');
  assert.equal(coverage.transcript.find(r => r.threadId === 'work').activeLeafIdNow, 'second-branch');
  assert.ok(rows.some(r => r.id === 'first-branch'));
  assert.ok(rows.some(r => r.id === 'second-branch'));
  assert.ok(rows.some(r => r.id === 'room-message'));
  assert.ok(inventory.threads.find(r => r.id === 'fork').archivedAt);
  assert.deepEqual(reconstructChunks(f.out, m), rows);
  const text = readFileSync(join(f.out, 'messages.jsonl'), 'utf8');
  for (const omitted of ['BEFORE_WINDOW', 'AFTER_WINDOW', 'CURRENT_REVIEW', 'OUTSIDE_DEPARTMENT', 'RAW_SCREEN_BYTES',
    'exampleSyntheticCredential0123456789', 'SYNTHETIC_SECRET_FIELD']) assert.ok(!text.includes(omitted), omitted);
  const eventText = readFileSync(join(f.out, 'events.jsonl'), 'utf8');
  assert.ok(!eventText.includes('RAW_PROVIDER_PAYLOAD'));
  assert.ok(!eventText.includes('RAW_NATIVE_PROMPT'));
  assert.equal(readRows(join(f.out, 'events.jsonl')).length, 2);
  const auto = readJson(join(f.out, 'automations.json'));
  assert.equal(auto.currentDefinitions.length, 2);
  assert.equal(auto.retainedRuns.length, 1);
  assert.equal(auto.retainedRuns[0].terminalAfterCutoff, true);
  assert.equal(auto.retainedRuns[0].promptAtRun, 'Rule in force during the run');
  assert.equal(auto.retainedRuns[0].output, 'Report prepared after cutoff');
  assert.deepEqual(auto.retainedOccurrences.map(o => o.stateNow).sort(), ['failed', 'missed', 'ran']);
  assert.ok(auto.retainedOccurrences.filter(o => o.stateNow !== 'ran').every(o => o.runIds.length === 0));
  const late = auto.retainedOccurrences.find(o => o.stateNow === 'ran');
  assert.equal(late.recordedAfterCutoff, false);
  assert.equal(late.terminalAfterCutoff, true);
});

test('scope never adds withheld threads, unrelated owners, remote bots or another Department', t => {
  const f = sandbox(t);
  json(join(f.root, 'bots.json'), [
    owner('chief', [task('approved'), task('withheld-thread')]),
    owner('unapproved-owner', [task('withheld-owner-thread')]),
    { ...owner('remote', [task('remote-thread')]), home: { place: 'elsewhere' } },
    owner('outside', [task('outside-thread')], 'Other Department'),
  ]);
  json(f.scope, { department: 'Delivery', owners: [
    grant('chief', 'bot', ['approved'], false, []), grant('remote'), grant('outside'),
  ] });
  for (const [id, body] of [['approved','Allowed'], ['withheld-thread','PRIVATE_THREAD'],
    ['withheld-owner-thread','PRIVATE_OWNER'],['remote-thread','REMOTE_BODY'],['outside-thread','OUTSIDE_BODY']]) {
    f.put(id, line(id + '-message', start + 1, body));
  }
  f.db.close();
  const result = f.collect();
  assert.equal(result.status, 2, result.error);
  const rows = readRows(join(f.out, 'messages.jsonl'));
  assert.equal(rows.length, 1);
  assert.equal(rows[0].message.text, 'Allowed');
  const m = readJson(join(f.out, 'manifest.json'));
  assert.equal(m.transcript.retrievedWithoutDetectedGaps, false);
  const gaps = readJson(join(f.out, 'coverage.json')).transcriptGaps;
  assert.ok(gaps.some(g => g.reason.includes('not found in the named Department')));
  assert.ok(gaps.some(g => g.reason.includes('remote bot')));
  assert.ok(gaps.some(g => g.reason.includes('not authorized')));
});

test('flipped registry supplies archived rows and excludes deleted records', t => {
  const f = sandbox(t);
  const chief = owner('chief', [task('active')]);
  delete chief.tasks;
  chief.threadsIn = { generation: 1 };
  json(join(f.root, 'bots.json'), [chief]);
  registry(f.root, 3, [
    ['bot', 'chief', task('active'), 0],
    ['bot', 'chief', task('archive', { archivedAt: end }), 1],
    ['bot', 'chief', task('deleted', { deletedAt: end }), 2],
    ['bot', 'outside', task('outside'), 0],
  ]);
  json(f.scope, { department: 'Delivery', owners: [grant('chief')] });
  for (const tid of ['active', 'archive', 'deleted', 'outside']) f.put(tid, line(tid + '-message', start + 1, tid));
  f.db.close();
  f.logs(['active', 'archive']);
  assert.equal(f.collect().status, 0);
  assert.deepEqual(readRows(join(f.out, 'messages.jsonl')).map(r => r.message.text), ['active', 'archive']);
  assert.equal(readJson(join(f.out, 'inventory.json')).registryLayout, 'rows');
});

test('missing and malformed sources are reported separately from actual transcript entries', t => {
  const f = sandbox(t);
  json(join(f.root, 'bots.json'), [owner('chief', [task('work')])]);
  rmSync(join(f.root, 'groups.json'));
  json(f.scope, { department: 'Delivery', owners: [grant('chief')] });
  f.put('work', line('bad', start + 1, 'bad row'), '{');
  f.put('work', line('ok', start + 2, 'Good row'));
  f.db.close();
  writeFileSync(join(f.root, 'events', 'work.ndjson'), 'malformed\n' + JSON.stringify({
    eventId: 'event', threadId: 'work', createdAt: new Date(start + 1).toISOString(), type: 'turn.started',
  }) + '\n');
  rmSync(join(f.root, 'routines.ledger.jsonl'));
  assert.equal(f.collect().status, 2);
  const m = readJson(join(f.out, 'manifest.json'));
  const c = readJson(join(f.out, 'coverage.json'));
  assert.equal(m.transcript.rows, 2);
  assert.equal(m.transcript.unreadRows, 1);
  assert.equal(m.transcript.distinctRecords, 1);
  assert.ok(c.transcriptGaps.some(g => g.source === 'groups.json'));
  assert.ok(c.logs.some(row => row.status === 'missing'));
  assert.ok(c.logs.some(row => row.status === 'partial'));
  assert.ok(c.supportingGaps.some(g => g.source === 'routines.ledger.jsonl'));
});

test('coverage accounts for every part and rejects stale or changed readings', t => {
  const f = sandbox(t);
  json(join(f.root, 'bots.json'), [owner('chief', [task('work')])]);
  json(f.scope, { department: 'Delivery', owners: [grant('chief')] });
  f.put('work', line('long', start + 1, 'long text 資料 😃 '.repeat(3000)));
  f.db.close();
  f.logs(['work']);
  assert.equal(f.collect().status, 0);
  const m = readJson(join(f.out, 'manifest.json'));
  const check = () => command('check-coverage.mjs', ['--bundle', f.out]);
  const receipt = chunk => ({ file: chunk.file, sha256: chunk.sha256, status: 'read' });
  const receipts = join(f.out, 'receipts.jsonl');
  const missing = check();
  assert.equal(missing.status, 2);
  assert.equal(missing.result.unreadRecords, 1);
  writeRows(receipts, [receipt(m.chunks[0])]);
  assert.equal(check().result.partialRecords, 1);
  writeRows(receipts, m.chunks.map(receipt));
  let complete = check();
  assert.equal(complete.status, 0);
  assert.equal(complete.result.readRecords, 1);
  writeRows(receipts, [...m.chunks.map(receipt), { ...receipt(m.chunks[0]), sha256: '0'.repeat(64) }]);
  assert.equal(check().status, 2);
  writeRows(receipts, [...readRows(receipts), receipt(m.chunks[0])]);
  assert.equal(check().status, 0);
  writeRows(receipts, m.chunks.map(receipt));
  const automationFile = join(f.out, 'automations.json');
  const original = readFileSync(automationFile);
  rmSync(automationFile);
  assert.ok(check().result.evidenceGaps.some(g => g.file === 'automations.json'));
  assert.equal(check().status, 2);
  writeFileSync(automationFile, original);
  writeFileSync(join(f.out, m.chunks[1].file), 'changed');
  complete = check();
  assert.equal(complete.status, 2);
  assert.ok(complete.result.pending.some(p => p.status === 'changed-or-missing'));
});

test('removed occurrences and automation records with unknown owners leave explicit gaps', t => {
  const f = sandbox(t);
  json(join(f.root, 'bots.json'), [owner('chief', [task('work')])]);
  json(f.scope, { department: 'Delivery', owners: [grant('chief')] });
  f.db.close();
  f.logs(['work']);
  json(join(f.root, 'routines.json'), {
    version: 1,
    routines: [
      { id: 'nightly', botId: 'chief', target: 'bot', name: 'Nightly', enabled: true },
      { id: 'owner-unknown', name: 'Unknown owner' },
    ],
    runs: [{ id: 'unknown-run', routineId: 'owner-unknown', scheduledFor: start + 100, status: 'failed' }],
  });
  writeRows(join(f.root, 'routines.ledger.jsonl'), [
    { v: 1, s: 0 },
    { s: 1, o: { routineId: 'nightly', dueAt: start + 100, madeAt: start + 150, state: 'missed', attempts: 0, runIds: [] } },
    { s: 2, x: ['nightly', start + 100] },
  ]);
  json(join(f.root, 'routines.ledger.mark'), { v: 1, seq: 2, at: end });
  assert.equal(f.collect().status, 2);
  const auto = readJson(join(f.out, 'automations.json'));
  assert.equal(auto.retainedOccurrences.length, 0);
  assert.ok(auto.gaps.some(g => g.reason === 'definition has no verified owner'));
  assert.ok(auto.gaps.some(g => g.reason === 'retained run has no verified owner'));
  assert.ok(auto.gaps.some(g => g.reason.includes('occurrence keys were removed')));
});

test('invalid scope paths and output in live storage are rejected before writing', t => {
  const f = sandbox(t);
  f.db.close();
  json(f.scope, { department: 'Delivery', owners: [grant('../outside')] });
  assert.equal(f.collect().status, 1);
  assert.equal(existsSync(f.out), false);
  json(f.scope, { department: 'Delivery', owners: [grant('chief')] });
  const result = command('collect.mjs', ['--data-dir', f.root, '--scope', f.scope, '--start', startISO, '--end', endISO, '--out', join(f.root, 'bad-output')]);
  assert.equal(result.status, 1);
  assert.ok(!existsSync(join(f.root, 'bad-output')));
  assert.ok(!readdirSync(f.root).includes('bad-output'));
});
