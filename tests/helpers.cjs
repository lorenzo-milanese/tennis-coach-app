/* global __dirname */
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const { DatabaseSync } = require('node:sqlite');

// Run the production modules against isolated substitutes for native Expo APIs.
function modules(mocks = {}) {
  const cache = new Map(Object.entries(mocks));
  function load(name) {
    if (cache.has(name)) return cache.get(name);
    const source = fs.readFileSync(path.join(__dirname, '../src/lib', name + '.ts'), 'utf8');
    const { outputText } = ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    });
    const exports = {};
    cache.set(name, exports);
    new Function('require', 'exports', outputText)(load, exports);
    return exports;
  }
  return load;
}

function storage(t, legacy = null) {
  const sql = new DatabaseSync(':memory:');
  t.after(() => sql.close());
  const db = {
    execAsync: (q) => sql.exec(q),
    getFirstAsync: (q) => sql.prepare(q).get(),
    getAllAsync: (q) => sql.prepare(q).all(),
    runAsync: (q, ...args) => sql.prepare(q).run(...args),
    async withExclusiveTransactionAsync(fn) {
      sql.exec('BEGIN');
      try {
        await fn(db);
        sql.exec('COMMIT');
      } catch (e) {
        sql.exec('ROLLBACK');
        throw e;
      }
    },
  };
  const load = modules({
    'expo-sqlite': { openDatabaseAsync: async () => db },
    '@react-native-async-storage/async-storage': { getItem: async () => legacy },
  });
  return { sql, ...load('./storage') };
}

function filesystem(t, readImportUndo = async () => undefined) {
  const root = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'tennis-test-'));
  t.after(() => fs.rmSync(root, { force: true, recursive: true }));
  class Entry {
    constructor(...parts) { this.uri = path.join(...parts.map((p) => p.uri ?? p)); }
    get exists() { return fs.existsSync(this.uri); }
    get name() { return path.basename(this.uri); }
    get modificationTime() { return fs.statSync(this.uri).mtimeMs; }
  }
  class Directory extends Entry {
    create() { fs.mkdirSync(this.uri); }
    list() { return fs.readdirSync(this.uri).map((name) => new File(this, name)); }
  }
  class File extends Entry {
    get size() { return fs.statSync(this.uri).size; }
    create() { fs.writeFileSync(this.uri, ''); }
    write(data) { fs.writeFileSync(this.uri, data); }
    text() { return fs.readFileSync(this.uri, 'utf8'); }
    delete() { fs.unlinkSync(this.uri); }
    move(to) { fs.renameSync(this.uri, to.uri); this.uri = to.uri; }
    open(mode) {
      const fd = fs.openSync(this.uri, mode);
      return {
        offset: 0,
        readBytes(n) {
          const buf = new Uint8Array(n);
          const count = fs.readSync(fd, buf, 0, n, this.offset);
          this.offset += count;
          return buf.subarray(0, count);
        },
        writeBytes(bytes) { fs.writeSync(fd, bytes); },
        close() { fs.closeSync(fd); },
      };
    }
  }
  const load = modules({
    'expo-file-system': { File, Directory, Paths: { document: root, cache: root }, FileMode: { ReadOnly: 'r', WriteOnly: 'w' } },
    'react-native': { Platform: { OS: 'android' } },
    '@react-native-async-storage/async-storage': {},
    './storage': { readImportUndo, recoverySource: async () => ({ database: new Uint8Array([1, 2]), legacy: 'broken' }) },
  });
  return { root, load, File };
}
module.exports = { modules, storage, filesystem };
