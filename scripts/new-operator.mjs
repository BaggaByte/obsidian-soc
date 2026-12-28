// Read a single password from a secret provider via stdin. Never log its value.
import {readFileSync, writeFileSync} from 'node:fs';
import bcrypt from 'bcryptjs';

const [username, role, file] = process.argv.slice(2);
if (!username || !/^[a-z0-9._-]{1,64}$/.test(username)
    || !['viewer','analyst','admin'].includes(role) || !file || process.stdin.isTTY) {
  throw new Error('Pipe a password into node scripts/new-operator.mjs username role new-file.json');
}
const password = readFileSync(0, 'utf8').replace(/\r?\n$/, '');
if (password.length < 16 || Buffer.byteLength(password) > 72 || /[\r\n]/.test(password))
  throw new Error('Use one line of at least 16 characters and at most 72 UTF-8 bytes');
const passwordHash = await bcrypt.hash(password, 12);
writeFileSync(file, JSON.stringify([{username, role, passwordHash}], null, 2) + '\n',
  {mode: 0o600, flag: 'wx'});
