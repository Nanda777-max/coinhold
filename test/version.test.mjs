import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stamped } from '../version.mjs';
test('index.html points at this version of every file (run "npm run stamp")', () => {
  assert.equal(readFileSync(new URL('../index.html', import.meta.url), 'utf8').replace(/\r/g, ''), stamped());
});
