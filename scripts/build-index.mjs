#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Rebuilds index.json for the current package version.
//
// Usage:
//   npm run build:index            # uses HEAD, requires a clean working tree
//   npm run build:index -- --commit <40-char-sha>
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
const locale = JSON.parse(readFileSync(path.join(root, 'locale/en.json'), 'utf8'));
const icon = readFileSync(path.join(root, 'icon.png')).toString('base64');

const commitFlag = process.argv.indexOf('--commit');
const explicitCommit = commitFlag > -1 ? process.argv[commitFlag + 1] : undefined;
const dirty = execFileSync('git', ['status', '--porcelain'], { cwd: root, encoding: 'utf8' }).trim();
if (!explicitCommit && dirty) {
  console.error('Working tree is dirty. Commit first, or pass --commit <sha>.');
  process.exit(1);
}
const commit = (explicitCommit || execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' })).trim();
if (!/^[0-9a-f]{40}$/.test(commit)) {
  console.error('The commit must be a full 40-character SHA-1.');
  process.exit(1);
}
execFileSync('git', ['cat-file', '-e', `${commit}^{commit}`], { cwd: root, stdio: 'ignore' });

const index = {
  format: 1,
  title: { en: 'FTW.BIZ Enhance' },
  description: { en: 'Plugins by @ftwbiz. Follow on X: https://x.com/ftwbiz' },
  plugins: [
    {
      name: pkg.name,
      title: { en: locale.meta?.title || 'Enhance captions' },
      description: {
        en: locale.meta?.description || 'Big centered captions and voice for every DeepSeek Harness reply. By @ftwbiz on X.',
      },
      icon: 'data:image/png;base64,' + icon,
      author: 'ftwbiz',
      homepage: pkg.homepage,
      repository: { url: pkg.repository.url },
      versions: [
        {
          version: pkg.version,
          publishTimestamp: Math.floor(Date.now() / 1000),
          source: { type: 'git', url: pkg.repository.url, commit },
          engines: { dsh: pkg.engines.dsh },
        },
      ],
    },
  ],
};
writeFileSync(path.join(root, 'index.json'), JSON.stringify(index, null, 2) + '\n');
console.log(`Wrote index.json for ${pkg.name} ${pkg.version} from ${commit.slice(0, 7)}.`);
