import {test} from 'node:test';
import assert from 'node:assert/strict';
import {originPolicy} from '../origins.mjs';

test('only explicit browser origins are accepted', () => {
  const check = originPolicy(3000, 'https://console.example');
  for (const origin of [undefined, 'http://localhost:3000', 'https://console.example'])
    assert.equal(check(origin), true);
  for (const origin of ['null', '', 'http://localhost:9000', 'https://console.example.invalid'])
    assert.equal(check(origin), false);
});

test('reject ambiguous configuration at startup', () => {
  for (const entry of ['*', 'http://public.example', 'https://test.example/path'])
    assert.throws(() => originPolicy(3000, entry));
});
