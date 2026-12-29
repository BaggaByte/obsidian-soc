import { DatabaseSync } from 'node:sqlite';
import { closeSync, openSync, lstatSync } from 'node:fs';
import { isAbsolute } from 'node:path';

export function openAudit(filename, production = false) {
  if (production && (!filename || !isAbsolute(filename))) {
    throw new Error('Set SOC_AUDIT_FILE to an absolute private database path');
  }
  if (filename && filename !== ':memory:') {
    try {
      closeSync(openSync(filename, 'wx', 0o600));
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
    }
    const info = lstatSync(filename);
    if (!info.isFile() || (process.platform !== 'win32' && (info.mode & 0o077))) {
      throw new Error('Use a private regular file for the audit database');
    }
  }
  const db = new DatabaseSync(filename || ':memory:');
  db.exec('PRAGMA trusted_schema=OFF; PRAGMA synchronous=FULL; PRAGMA busy_timeout=2000;');
  db.exec('CREATE TABLE IF NOT EXISTS audit (id INTEGER PRIMARY KEY AUTOINCREMENT, event TEXT NOT NULL) STRICT');
  const insert = db.prepare('INSERT INTO audit(event) VALUES (?)');
  const select = db.prepare('SELECT id, event FROM audit ORDER BY id DESC LIMIT 1000');
  return {
    append(event) {
      const {lastInsertRowid} = insert.run(JSON.stringify(event));
      return {...event, id: lastInsertRowid};
    },
    recent() {
      return select.all().map(({event, id}) => ({...JSON.parse(event), id}));
    },
    close() { db.close(); },
  };
}
