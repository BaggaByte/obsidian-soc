import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openAudit } from '../audit.mjs';

test('restart preserves audit order and never seeds example identities', t => {
  const dir = mkdtempSync(join(tmpdir(), 'audit-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  const file = join(dir, 'audit.db');
  const first = openAudit(file, true);
  assert.deepEqual(first.recent(), []);
  const entry = first.append({userId: 'alice', action: 'LOGIN'});
  first.close();
  const second = openAudit(file, true);
  const last = second.append({userId: 'bob', action: 'LOGIN'});
  assert.deepEqual(second.recent(), [last, entry]);
  assert.equal(last.id, entry.id + 1);
  second.close();
});

test('production rejects volatile storage', () => {
  for (const file of [undefined, ':memory:', './local']) {
    assert.throws(() => openAudit(file, true), /SOC_AUDIT_FILE/);
  }
});

test('alert updates are atomic and delayed enrichment cannot revive archives', t => {
  const dir = mkdtempSync(join(tmpdir(), 'alerts-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  const file = join(dir, 'events.db');
  const alert = {id: 'fixture', sourceIp: '192.0.2.1', count: 1};
  const db = openAudit(file, true);
  db.saveAlerts([alert]);
  const updated = {...alert, acknowledged: true, count: 2};
  assert.throws(() => db.saveAlerts([updated, {}]));
  assert.deepEqual(db.alerts(), [alert]);
  db.saveAlerts([updated]);
  db.close();
  const reopened = openAudit(file, true);
  assert.deepEqual(reopened.alerts(), [updated]);
  const redacted = {...updated, sourceIp: '[redacted]'};
  reopened.saveAlerts([redacted], true);
  reopened.saveAlerts([updated]);
  assert.deepEqual(reopened.alerts(), []);
  assert.deepEqual(reopened.alerts(true), [redacted]);
  reopened.close();
});
