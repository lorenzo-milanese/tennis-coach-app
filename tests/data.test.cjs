const { Buffer } = require('node:buffer');
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { modules, storage, filesystem } = require('./helpers.cjs');

const load = modules();
const { sampleData, parseImport, makeBackup, PWA_FORMAT } = load('./importExport');
const { createSaver } = load('./persistence');
const empty = { drills: [], sessions: [], favorites: [] };

test('sample and deliberately empty JSON backups round trip', () => {
  for (const data of [sampleData(), empty]) assert.deepEqual(parseImport(makeBackup(data)), data);
});

test('reject unrelated JSON, unsupported versions, partial rows and dangling links', () => {
  const backup = JSON.parse(makeBackup(sampleData()));
  for (const bad of [{ x: 1 }, { f: [] }, { S: [1], x: [] }, { ...backup, version: 99 }, { ...backup, data: {} },
    { format: PWA_FORMAT, drills: [{}] }]) assert.throws(() => parseImport(JSON.stringify(bad)));
  const d = sampleData();
  for (const patch of [{ favorites: ['missing'] }, { sessions: [{}] }, { drills: [...d.drills, d.drills[0]] },
    { drills: [{ ...d.drills[0], scheme: { p: [['x', 1]] } }, ...d.drills.slice(1)] }])
    assert.throws(() => parseImport(makeBackup({ ...d, ...patch })));
});

test('both web formats and repeated session items are preserved', () => {
  const drill = { id: 'my', n: 'Volée' };
  const data = parseImport(JSON.stringify({ format: PWA_FORMAT, drills: [drill], sessions: [{ items: ['my', { id: 'my' }] }] }));
  assert.deepEqual(data.sessions[0].items, ['my', 'my']);
  assert.ok(parseImport(JSON.stringify({ u: [drill], f: ['my'], x: [] })).favorites.includes('my'));
});

test('SQLite migrates only once, then stores ordered duplicates and removals', async (t) => {
  const d = sampleData();
  const { loadData, saveData } = storage(t, JSON.stringify(d));
  const first = await loadData();
  assert.deepEqual(first, d);
  const next = { ...first, sessions: [{ ...first.sessions[0], items: ['d1', 'd3', 'd1'] }] };
  await saveData(next, first);
  assert.deepEqual(await loadData(), next);
  await saveData(empty, next);
  assert.deepEqual(await loadData(), empty);
});

test('unreadable legacy store is never initialized as sample data', async (t) => {
  const { loadData, sql } = storage(t, '{');
  await assert.rejects(loadData(), SyntaxError);
  assert.equal(sql.prepare('SELECT count(*) n FROM meta').get().n, 0);
});

test('favorites leave drills untouched and failed replacements roll back', async (t) => {
  const { sql, saveData, loadData } = storage(t);
  assert.equal(await loadData(), null);
  const d = sampleData();
  await saveData(d);
  sql.exec("CREATE TRIGGER fail BEFORE INSERT ON drills BEGIN SELECT RAISE(ABORT,'stop'); END;");
  const updated = { ...d, favorites: ['d1'] };
  await saveData(updated, d);
  await assert.rejects(saveData(d));
  assert.deepEqual(await loadData(), updated);
  sql.exec("UPDATE drills SET scheme='{' WHERE id='d1'");
  await assert.rejects(loadData());
});

test('failed edits retain the last committed baseline and retry only the latest data', async () => {
  const original = sampleData();
  const attempts = [];
  const failures = [];
  const saver = createSaver(async (data, old) => {
    attempts.push([data, old]);
    if (attempts.length === 1) throw Error('disk');
  }, (failed) => failures.push(failed), original);
  saver.schedule(empty);
  assert.equal(await saver.flush(), false);
  const next = sampleData();
  saver.schedule(next);
  assert.equal(await saver.flush(), true);
  assert.deepEqual(failures, [true, false]);
  assert.equal(attempts[1][1], original);
  assert.equal(attempts[1][0], next);
});

test('replacement waits for edits and a verified backup, failed imports are never replayed', async () => {
  const order = [];
  const saver = createSaver(async (d) => {
    order.push(d === empty ? 'replace' : 'edit');
    if (d === empty) throw Error('disk');
  }, () => {});
  saver.schedule(sampleData());
  await assert.rejects(saver.replace(empty, async () => { throw Error('backup'); }), /copia/);
  assert.deepEqual(order, ['edit']);
  await assert.rejects(saver.replace(empty, async () => order.push('backup')), /Salvataggio/);
  await saver.flush();
  assert.deepEqual(order, ['edit', 'backup', 'replace']);
});

test('keep daily and pre-import copies, detect failed verification and preserve raw recovery data', async (t) => {
  const { load, File, root } = filesystem(t);
  const { autoBackup, listBackups, preserveUnreadable } = load('./backups');
  await autoBackup(empty, 'daily');
  await autoBackup(sampleData(), 'daily');
  assert.deepEqual((await listBackups())[0].data, empty);
  for (let i = 0; i < 16; i++) await autoBackup(sampleData(), 'before-import');
  assert.equal((await listBackups()).length, 3);
  // Copies left by the old limit of 14 go away on the next launch, even on a day already backed up.
  for (let i = 0; i < 10; i++) fs.copyFileSync((await listBackups())[0].uri, root + '/backups/old-' + i + '.json');
  await autoBackup(sampleData(), 'daily');
  assert.equal(fs.readdirSync(root + '/backups').filter((name) => name.endsWith('.json')).length, 3);
  await preserveUnreadable();
  assert.ok(fs.readdirSync(root + '/backups').some((name) => name.endsWith('.db')));
  File.prototype.write = () => {};
  await assert.rejects(autoBackup(empty, 'before-import'));
  assert.equal((await listBackups()).length, 3);
});

test('portable backup streams multiple clips, remaps paths, handles failure and truncation', async (t) => {
  const { load, root } = filesystem(t);
  const { exportFile, inspectFile, applyPlan, localPlan } = load('./archive');
  const data = sampleData();
  const clips = [Buffer.alloc(600000, 42), Buffer.from('second')];
  fs.mkdirSync(root + '/video');
  clips.forEach((bytes, i) => {
    const uri = root + '/video/v' + i + '.mp4';
    fs.writeFileSync(uri, bytes);
    data.drills[i].video = { kind: 'file', uri, name: 'video.mp4' };
  });
  const { uri } = await exportFile(data);
  for (const d of data.drills.slice(0, 2)) fs.unlinkSync(d.video.uri);
  assert.equal(localPlan(data).missing, 2);
  const plan = await inspectFile(uri);
  await assert.rejects(applyPlan(plan, async () => { throw Error('save'); }));
  assert.deepEqual(fs.readdirSync(root + '/video'), []);
  await applyPlan(plan, async (restored) => {
    clips.forEach((bytes, i) => assert.deepEqual(fs.readFileSync(restored.drills[i].video.uri), bytes));
  });
  fs.truncateSync(uri, fs.statSync(uri).size - 1);
  await assert.rejects(inspectFile(uri));
});

test('old clips used by the current state or an automatic copy survive cleanup', async (t) => {
  const { root, load } = filesystem(t);
  const { autoBackup, pruneUnusedVideos } = load('./backups');
  const current = sampleData();
  const older = sampleData();
  fs.mkdirSync(root + '/video');
  function clip(name) {
    const uri = root + '/video/clip-' + name + '-film.mp4';
    fs.writeFileSync(uri, name);
    fs.utimesSync(uri, 1000000, 1000000);
    return { kind: 'file', name, uri };
  }
  older.drills[0].video = clip('old');
  current.drills[0].video = clip('active');
  const unused = clip('unused');
  await autoBackup(older, 'before-import');
  await pruneUnusedVideos(current);
  assert.ok(fs.existsSync(older.drills[0].video.uri));
  assert.ok(fs.existsSync(current.drills[0].video.uri));
  assert.ok(!fs.existsSync(unused.uri));
});

test('one writer at a time even when background flush and import overlap', async () => {
  const steps = [];
  let release;
  const wait = new Promise((resolve) => { release = resolve; });
  const first = sampleData();
  const second = sampleData();
  const saver = createSaver(async (data, old) => {
    if (data === first) {
      steps.push('start');
      await wait;
      steps.push('finish');
    } else if (data === second) {
      assert.equal(old, first);
      steps.push('second');
    } else steps.push('import');
  }, () => {});
  saver.schedule(first);
  const flush = saver.flush();
  saver.schedule(second);
  const replacing = saver.replace(empty, async () => steps.push('backup'));
  await assert.rejects(saver.replace(empty, async () => {}), /in corso/);
  assert.deepEqual(steps, ['start']);
  release();
  await Promise.all([flush, replacing]);
  saver.schedule(empty);
  await saver.flush();
  assert.deepEqual(steps, ['start', 'finish', 'second', 'backup', 'import']);
});
