// SPDX-License-Identifier: MIT
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => readFileSync(path.join(root, file), 'utf8');
const json = (file) => JSON.parse(read(file));
const pkg = json('package.json');
const index = json('index.json');
const en = json('locale/en.json');
const plugin = index.plugins[0];

test('market index has the required shape and promotion metadata', () => {
  assert.equal(index.format, 1);
  assert.ok(index.title.en);
  assert.ok(index.description.en);
  assert.equal(index.plugins.length, 1);
  assert.equal(plugin.name, pkg.name);
  assert.equal(plugin.author, 'ftwbiz');
  assert.equal(plugin.homepage, 'https://x.com/ftwbiz');
  assert.equal(plugin.repository.url, pkg.repository.url);
  assert.equal(plugin.title.en, en.meta.title);
  assert.ok(plugin.description.en.includes('@ftwbiz'));
});

test('the current version is listed and its source commit matches package.json', () => {
  const version = plugin.versions.find((entry) => entry.version === pkg.version);
  assert.ok(version, `index lists ${pkg.version}`);
  assert.equal(version.engines.dsh, pkg.engines.dsh);
  assert.match(version.source.commit, /^[0-9a-f]{40}$/);
  execFileSync('git', ['cat-file', '-e', `${version.source.commit}^{commit}`], { cwd: root });
  const atCommit = JSON.parse(
    execFileSync('git', ['show', `${version.source.commit}:package.json`], { cwd: root, encoding: 'utf8' }),
  );
  assert.equal(atCommit.name, pkg.name);
  assert.equal(atCommit.version, pkg.version);
  assert.equal(atCommit.repository.url, pkg.repository.url);
});

test('icon is an inline PNG under the 32 KiB market limit', () => {
  assert.match(plugin.icon, /^data:image\/png;base64,/);
  const bytes = Buffer.from(plugin.icon.split(',')[1], 'base64');
  assert.ok(bytes.length > 0);
  assert.ok(bytes.length <= 32768);
  assert.deepEqual([...bytes.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
});
