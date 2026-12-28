import {readFileSync} from 'node:fs';

// Production authentication never falls back to the preview directory.
export function loadOperators(env) {
  if (env.NODE_ENV !== 'production' && !env.SOC_USERS_FILE) return null;
  const {JWT_SECRET, IPC_HMAC_SECRET, SOC_USERS_FILE} = env;
  if (!SOC_USERS_FILE) throw new Error('SOC_USERS_FILE is required');
  if ([JWT_SECRET, IPC_HMAC_SECRET].some(s => !s || s.trim().length < 32)
      || JWT_SECRET === IPC_HMAC_SECRET) {
    throw new Error('Set independent JWT_SECRET and IPC_HMAC_SECRET values of at least 32 characters');
  }
  let rows;
  try {
    rows = JSON.parse(readFileSync(SOC_USERS_FILE, 'utf8'));
  } catch {
    throw new Error('Cannot read operator directory as JSON');
  }
  if (!Array.isArray(rows) || !rows.length) throw new Error('Operator directory is empty');
  const index = new Map();
  for (const row of rows) {
    if (typeof row?.username !== 'string' || !/^[a-z0-9._-]{1,64}$/.test(row.username)
        || index.has(row.username) || !['admin','analyst','viewer'].includes(row.role)
        || typeof row.passwordHash !== 'string'
        || !/^\$2[aby]\$1[0-4]\$[./A-Za-z0-9]{53}$/.test(row.passwordHash)) {
      throw new Error('Invalid operator record or duplicate username');
    }
    index.set(row.username, {
      id: row.username, username: row.username, name: row.username,
      role: row.role, password: row.passwordHash
    });
  }
  return index;
}
