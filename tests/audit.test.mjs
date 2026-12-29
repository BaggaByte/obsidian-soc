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
