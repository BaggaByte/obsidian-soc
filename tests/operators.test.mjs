import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {loadOperators} from '../operators.mjs';

test('production cannot fall back to demo accounts', () => {
  assert.throws(() => loadOperators({NODE_ENV:'production'}), /SOC_USERS_FILE/);
  assert.equal(loadOperators({NODE_ENV:'development'}), null);
});

test('production requires valid, unique operators and separate secrets', t => {
  const dir = mkdtempSync(join(tmpdir(), 'operator-test-'));
  t.after(() => rmSync(dir, {recursive:true, force:true}));
  const env = {NODE_ENV:'production', JWT_SECRET:'a'.repeat(40), IPC_HMAC_SECRET:'b'.repeat(40),
    SOC_USERS_FILE:join(dir,'users.json')};
  const row = {username:'op',role:'viewer',passwordHash:'$2b$12$'+'a'.repeat(53)};
  for (const invalid of [[], [row,row], [{...row,role:'owner'}], [{...row,passwordHash:'plaintext'}]]) {
    writeFileSync(env.SOC_USERS_FILE, JSON.stringify(invalid));
    assert.throws(() => loadOperators(env));
  }
  writeFileSync(env.SOC_USERS_FILE, JSON.stringify([row]));
  assert.equal(loadOperators(env).get('op').role, 'viewer');
  assert.equal(loadOperators(env).has('admin'), false);
  assert.throws(() => loadOperators({...env, JWT_SECRET:env.IPC_HMAC_SECRET}));
});
