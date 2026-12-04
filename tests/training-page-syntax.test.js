'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');

for (const lang of ['zh', 'en']) {
  test(`inline training module parses (${lang})`, () => {
    const html = readFileSync(join(__dirname, '..', `training.${lang}.html`), 'utf8');
    const script = html.match(/<script type="module">([\s\S]*?)<\/script>/);
    assert.ok(script, 'training entry point contains an inline module');
    const result = spawnSync(process.execPath, ['--check', '--input-type=module'], {
      input: script[1],
      encoding: 'utf8',
    });
    assert.ifError(result.error);
    assert.equal(result.status, 0, result.stderr);
  });
}
