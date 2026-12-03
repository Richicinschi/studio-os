// tools/export/test/maintaining-release.test.mjs
// The release routine in docs/MAINTAINING.md names the plugin steps: the plugins validated, then the one
// scripted light-path run each release makes (public issue #32), both before the publish; `claude plugin eval`
// only through plugin-eval.mjs, never as a release step; and every paid run in a config folder of its own,
// apart from the maintainer's own setup.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const KIT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const read = (r) => readFileSync(path.join(KIT, r), 'utf8').replace(/\r\n/g, '\n');
const flat = (s) => s.replace(/\s+/g, ' ');

const maintaining = read('docs/MAINTAINING.md');
const publishing = flat(maintaining.split('\n## Publishing a release\n')[1]?.split('\n## ')[0] || '');
const sentences = publishing.split(/(?<=\.\**) (?=[A-Z*`])/);
const sentenceWith = (...parts) => sentences.find((s) => parts.every((p) => s.includes(p)));

test('the release routine names the plugin steps, in order, before the publish', () => {
  assert.ok(publishing, 'docs/MAINTAINING.md has no "Publishing a release" section');
  const validate = publishing.indexOf('node tools/export/plugins.mjs --validate .');
  const lightPath = publishing.indexOf('node tools/export/light-path-run.mjs');
  const publish = publishing.indexOf('git worktree add --detach');
  assert.ok(validate >= 0, 'the routine does not run node tools/export/plugins.mjs --validate .');
  assert.ok(lightPath >= 0, 'the routine does not run node tools/export/light-path-run.mjs');
  assert.ok(publish >= 0, 'the publish commands (git worktree add --detach) are not found');
  assert.ok(validate < lightPath, 'the plugins are validated before the light-path run');
  assert.ok(publish > lightPath, 'both plugin steps come before the publish commands');
});

test('claude plugin eval runs only through plugin-eval.mjs, on the owner\'s go, and is not a release step', () => {
  assert.ok(sentenceWith('`claude plugin eval`', 'only through', '`tools/export/plugin-eval.mjs`'),
    'no sentence says claude plugin eval runs only through tools/export/plugin-eval.mjs');
  assert.ok(sentenceWith('not a release step', 'only when the owner asks'),'no sentence says the eval is not a release step and runs on the owner\'s go');
});

test('every paid run uses a config folder of its own, apart from your own setup', () => {
  assert.ok(sentenceWith('Every paid run', 'config folder kept for paid runs, apart from your own setup'),
    'no sentence says every paid run uses a config folder kept for paid runs, apart from your own setup');
});

test('the semver line stays', () => {
  assert.match(maintaining, /\n## Versioning\n\nSemver\. A new or changed item is a minor version\. A removed item or a changed adoption protocol is a major version/);
});

test('the README says the domains come as plugins from your own kit folder', () => {
  const line = read('README.md').split('\n').find((l) => /plugin/i.test(l) && /your own kit folder/.test(l));
  assert.ok(line, 'README.md has no line on the domains as plugins, from your own kit folder');
  assert.match(line, /marketplace/);
  // The snapshot route, never the kit folder or GitHub as the marketplace (a plugin from a folder loads in place).
  assert.match(line, /`tools\/plugin-snapshot\.mjs` write it into a snapshot in your setup/);
  assert.match(line, /Never add the kit folder or GitHub as a marketplace/);
  assert.equal(/marketplace add <your kit folder>/.test(line), false);
  // The hash proves the files unchanged since the check before the scan, not that what loads is what the scan read.
  assert.match(line, /only if its files are unchanged since a check made before your scan/);
  assert.equal(/what you scanned/.test(line), false);
});
