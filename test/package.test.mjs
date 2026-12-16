// SPDX-License-Identifier: MIT
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => readFileSync(path.join(root, file), 'utf8');
const json = (file) => JSON.parse(read(file));

test('package manifest is a DSH client bundle', () => {
  const pkg = json('package.json');
  assert.equal(pkg.type, 'module');
  assert.equal(pkg.license, 'MIT');
  assert.equal(pkg.dsh?.bundle?.patch, './cordis.patch.yml');
  assert.equal(pkg.dsh?.client?.platform, 'web');
  assert.deepEqual(pkg.dsh.client.inject, [
    '@deepseek-ai/dsh-client-ui-conversation',
    '@deepseek-ai/dsh-client-ui-chat',
  ]);
  assert.equal(pkg.exports['./client'], './client.js');
  assert.ok(pkg.engines?.dsh);
});

test('files referenced by the bundle exist', () => {
  for (const file of [
    'index.js',
    'client.js',
    'cordis.patch.yml',
    'icon.png',
    'locale/en.json',
    'locale/zh.json',
    'LICENSE',
    'PRIVACY.md',
    'README.md',
  ]) {
    assert.ok(existsSync(path.join(root, file)), `${file} exists`);
  }
  const patch = read('cordis.patch.yml');
  assert.match(patch, /id:\s*enhance-voice/);
  assert.match(patch, /@local\/enhance-voice/);
});

test('client bundle passes static security checks', () => {
  const src = read('client.js');
  for (const banned of [
    /\beval\s*\(/,
    /new\s+Function\s*\(/,
    /innerHTML/,
    /document\.write\s*\(/,
    /\bfetch\s*\(/,
    /XMLHttpRequest/,
    /WebSocket/,
    /\bhttp:\/\//,
  ]) {
    assert.doesNotMatch(src, banned, String(banned));
  }
  assert.match(src, /https:\/\/x\.com\/ftwbiz/);
});

test('MIT license is present', () => {
  const license = read('LICENSE');
  assert.match(license, /^MIT License/);
  assert.match(license, /Copyright \(c\) 2026 ftwbiz/);
});
