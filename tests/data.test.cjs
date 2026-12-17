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
  await assert.rejects(saver.replace(empty, async () => { order.push('backup'); return makeBackup(sampleData()); }), /Salvataggio/);
  await saver.flush();
  assert.deepEqual(order, ['edit', 'backup', 'replace']);
});

test('only the last import can be undone, even after edits and a reload', async (t) => {
  const db = storage(t);
  const { load, root } = filesystem(t, db.readImportUndo);
  const { lastImportCopy, prepareImportUndo } = load('./backups');
  const first = sampleData();
  const second = { ...first, favorites: ['d1'] };
  const altered = { ...first, sessions: [] };
  await db.saveData(first);
  assert.equal(await lastImportCopy(), null);
  const saver = createSaver(db.saveData, () => {}, first);
  await saver.replace(second, async () => prepareImportUndo(first));
  assert.deepEqual(await lastImportCopy(), first);
  saver.schedule(altered);
  await saver.flush();
  assert.deepEqual(await lastImportCopy(), first);
  await saver.replace(empty, async () => prepareImportUndo(altered));
  assert.deepEqual(await db.loadData(), empty);
  const undo = await lastImportCopy();
  assert.deepEqual(undo, altered);
  const afterRestart = createSaver(db.saveData, () => {}, await db.loadData());
  await afterRestart.replace(undo, async () => null);
  assert.deepEqual(await db.loadData(), altered);
  assert.equal(await lastImportCopy(), null);
  assert.deepEqual(fs.readdirSync(root + '/backups'), []);
});

test('failed import and failed undo both roll back the data and the undo slot', async (t) => {
  const db = storage(t);
  const { load } = filesystem(t, db.readImportUndo);
  const { lastImportCopy, prepareImportUndo } = load('./backups');
  const original = sampleData();
  const imported = { ...original, favorites: [] };
  await db.saveData(original);
  const saver = createSaver(db.saveData, () => {}, original);
  await saver.replace(imported, async () => prepareImportUndo(original));
  db.sql.exec("CREATE TRIGGER fail BEFORE INSERT ON drills BEGIN SELECT RAISE(ABORT,'disk'); END;");
  await assert.rejects(saver.replace(original, async () => prepareImportUndo(imported)), /Salvataggio/);
  assert.deepEqual(await lastImportCopy(), original);
  await assert.rejects(saver.replace(original, async () => null), /Salvataggio/);
  assert.deepEqual(await db.loadData(), imported);
  assert.deepEqual(await lastImportCopy(), original);
  db.sql.exec('DROP TRIGGER fail');
  await saver.replace(original, async () => null);
  assert.equal(await lastImportCopy(), null);
});

test('older copies stay on disk but daily files never become undo targets', async (t) => {
  const db = storage(t);
  const { load, root } = filesystem(t, db.readImportUndo);
  const { lastImportCopy, preserveUnreadable } = load('./backups');
  const dir = root + '/backups/';
  fs.mkdirSync(dir);
  fs.writeFileSync(dir + 'daily-2026-12-01.json', makeBackup(empty));
  assert.equal(await lastImportCopy(), null);
  fs.writeFileSync(dir + 'before-import-old.json', makeBackup(empty));
  fs.utimesSync(dir + 'before-import-old.json', 1000, 1000);
  fs.writeFileSync(dir + 'before-import-new.json', makeBackup(sampleData()));
  assert.deepEqual(await lastImportCopy(), sampleData());
  await db.saveData(sampleData(), undefined, null);
  assert.equal(await lastImportCopy(), null);
  await preserveUnreadable();
  assert.equal(fs.readdirSync(dir).filter((name) => name.endsWith('.json')).length, 3);
  assert.ok(fs.readdirSync(dir).some((name) => name.endsWith('.db')));
});

test('web keeps one undo across reloads, rejects failed writes and consumes the undo once', async () => {
  const store = new Map();
  const storage = {
    getItem: async (key) => store.get(key) ?? null,
    setItem: async (key, value) => store.set(key, value),
  };
  const boot = () => modules({ '@react-native-async-storage/async-storage': storage })('./storage.web');
  const data = sampleData();
  await boot().saveData(data);
  assert.equal(await boot().readImportUndo(), undefined);
  const backup = makeBackup(data);
  await boot().saveData(empty, undefined, backup);
  const edited = { ...data, sessions: [] };
  await boot().saveData(edited);
  assert.equal(await boot().readImportUndo(), backup);
  assert.deepEqual(await boot().loadData(), edited);
  const write = storage.setItem;
  storage.setItem = async () => { throw Error('quota'); };
  await assert.rejects(boot().saveData(data, undefined, null));
  assert.equal(await boot().readImportUndo(), backup);
  assert.deepEqual(await boot().loadData(), edited);
  storage.setItem = write;
  await boot().saveData(data, undefined, null);
  assert.equal(await boot().readImportUndo(), null);
  assert.deepEqual(await boot().loadData(), data);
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

test('old clips used by the current state or the import undo survive cleanup', async (t) => {
  const db = storage(t);
  const { root, load } = filesystem(t, db.readImportUndo);
  const { prepareImportUndo, pruneUnusedVideos } = load('./backups');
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
  await db.saveData(current, undefined, prepareImportUndo(older));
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
  const replacing = saver.replace(empty, async () => { steps.push('backup'); return makeBackup(second); });
  await assert.rejects(saver.replace(empty, async () => {}), /in corso/);
  assert.deepEqual(steps, ['start']);
  release();
  await Promise.all([flush, replacing]);
  saver.schedule(empty);
  await saver.flush();
  assert.deepEqual(steps, ['start', 'finish', 'second', 'backup', 'import']);
});
