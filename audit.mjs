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
  db.exec('CREATE TABLE IF NOT EXISTS alerts (id TEXT PRIMARY KEY, archived INTEGER NOT NULL, body TEXT NOT NULL) STRICT');
  const save = db.prepare(
    'INSERT INTO alerts(id, archived, body) VALUES (?, ?, ?) ' +
    'ON CONFLICT(id) DO UPDATE SET archived=excluded.archived, body=excluded.body ' +
    'WHERE alerts.archived <= excluded.archived'
  );
  const load = db.prepare('SELECT body FROM alerts WHERE archived = ? ORDER BY rowid DESC');
  const insert = db.prepare('INSERT INTO audit(event) VALUES (?)');
  const select = db.prepare('SELECT id, event FROM audit ORDER BY id DESC LIMIT 1000');
  return {
    saveAlerts(entries, archived = false) {
      db.exec('BEGIN IMMEDIATE');
      try {
        for (const row of entries) {
          if (typeof row.id !== 'string' || !row.id) throw new Error('Missing alert ID');
          save.run(row.id, Number(archived), JSON.stringify(row));
        }
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
    alerts(archived = false) {
      const when = item => Date.parse(item.archivedAt || item.lastSeen || item.timestamp);
      return load.all(Number(archived)).map(row => JSON.parse(row.body))
        .sort((a, b) => when(b) - when(a));
    },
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
