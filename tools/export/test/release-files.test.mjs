// tools/export/test/release-files.test.mjs
// Public issue #66, option 1: a page per release that lists every changed file under its item, with one
// line of why; and the check that the release commit holds exactly what the page lists.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { catalogItemFiles, releaseDiff } from '../changelog.mjs';
import { changedFiles, checkPage, checkState, gateWhy, groupOf, main, parseWhy, releaseFilesPage } from '../release-files.mjs';

const manifest = { items: [
  { id: 'alpha', kind: 'skill', status: 'shipped' },
  { id: 'front-door', kind: 'practice', status: 'shipped', files: ['templates/AGENTS.md'] },
  { id: 'hooks', kind: 'practice', status: 'shipped', files: ['templates/git-hooks'] },
  { id: 'secret-thing', kind: 'skill', status: 'private' },
] };

test('each file goes under its item where the kit knows one, else under its folder', () => {
  const cases = {
    'catalog/skills/alpha/SKILL.md': 'skill:alpha', 'catalog/agents/gamma.md': 'agent:gamma', 'catalog/packs/media/skills/x.md': 'pack:media',
    'cards/pack-media.md': 'pack:media', 'cards/alpha.md': 'skill:alpha', 'cards/front-door.md': 'practice:front-door', 'cards/secret-thing.md': 'cards',
    'templates/AGENTS.md': 'practice:front-door', 'templates/git-hooks/pre-commit': 'practice:hooks', 'templates/handoffs/TEMPLATE.md': 'templates',
    '.claude/skills/drill-to-adopt/phases/1-audit.md': 'kit skill:drill-to-adopt', 'modules/01-continuity/README.md': 'module:01-continuity',
    'docs/facts.md': 'docs', 'README.md': 'the top folder', 'tools/export/build.mjs': 'tools',
  };
  for (const [file, group] of Object.entries(cases)) assert.equal(groupOf(file, manifest), group, file);
});

test('the page lists every file under its group, itself included, items first, with its why or "Not given"', () => {
  const files = [
    { status: 'changed', path: 'README.md' }, { status: 'added', path: 'catalog/skills/alpha/new.md' },
    { status: 'changed', path: 'cards/alpha.md' }, { status: 'removed', path: 'docs/old.md' }, { status: 'changed', path: 'templates/AGENTS.md' },
  ];
  const { text, groups, missing, unused } = releaseFilesPage({ version: '3.5.0', previous: '3.4.0', files, manifest, why: { 'skill:alpha': 'A new step for large inputs.', 'skill:beta': 'x' } });
  assert.deepEqual(groups, ['skill:alpha', 'practice:front-door', 'docs', 'the top folder']);
  assert.deepEqual(missing, ['practice:front-door', 'docs', 'the top folder']);
  assert.deepEqual(unused, ['skill:beta'], 'a why for a group with no changed file is reported');
  assert.match(text, /^# Studio OS v3\.5\.0: every changed file$/m);
  assert.match(text, /^From v3\.4\.0 to v3\.5\.0: 6 files, 2 added, 3 changed, 1 removed,/m);
  assert.match(text, /^## skill:alpha\n\nWhy: A new step for large inputs\.\n\n- changed `cards\/alpha\.md`\n- added `catalog\/skills\/alpha\/new\.md`$/m);
  assert.match(text, /^## practice:front-door\n\nWhy: Not given\.\n\n- changed `templates\/AGENTS\.md`$/m);
  assert.match(text, /^## docs\n\nWhy: Not given\.\n\n- removed `docs\/old\.md`\n- added `docs\/releases\/v3\.5\.0\.md`$/m, 'the page lists itself');
  assert.deepEqual(parseWhy(['skill:alpha=Why, with = inside.']), { 'skill:alpha': 'Why, with = inside.' });
  assert.throws(() => parseWhy(['skill:alpha']), /<group>=<text>/);
  assert.throws(() => parseWhy(['skill:alpha=  ']), /<group>=<text>/);
  assert.deepEqual(gateWhy({ 'skill:alpha': 'Fine.', 'docs': 'Thanks to Quenlin.' }, ['Quenlin']), ['--why docs: denied term #1']);
});

function repo(t) {
  const root = mkdtempSync(path.join(os.tmpdir(), 'kit-release-files-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const git = (args) => execFileSync('git', ['-C', root, ...args], { encoding: 'utf8' });
  const w = (rel, text) => { mkdirSync(path.dirname(path.join(root, rel)), { recursive: true }); writeFileSync(path.join(root, rel), text); };
  git(['init', '-q']);
  for (const [k, v] of [['user.name', 'test'], ['user.email', 'test@example.invalid'], ['commit.gpgsign', 'false'], ['tag.gpgsign', 'false'], ['core.quotepath', 'true']]) git(['config', k, v]);
  return { root, git, w };
}

test('changedFiles reads git: what differs from the tag, new files git does not ignore, renames as a removal and an addition, any name', (t) => {
  const { root, git, w } = repo(t);
  w('README.md', 'a\n'); w('docs/old.md', 'old\n'); w('docs/moved.md', 'moved\n'); w('.gitignore', 'tools/export/*.local.txt\n');
  git(['add', '.']); git(['commit', '-q', '-m', 'v3.4.0']); git(['tag', 'v3.4.0']);
  w('README.md', 'b\n'); unlinkSync(path.join(root, 'docs/old.md')); w('catalog/skills/alpha/SKILL.md', 'new\n'); w('tools/export/privacy.local.txt', 'never listed\n');
  git(['mv', 'docs/moved.md', 'docs/now here.md']);
  w('docs/café notes.md', 'accents\n');
  assert.deepEqual(changedFiles(git, 'v3.4.0'), [
    { status: 'changed', path: 'README.md' }, { status: 'added', path: 'catalog/skills/alpha/SKILL.md' }, { status: 'added', path: 'docs/café notes.md' },
    { status: 'removed', path: 'docs/moved.md' }, { status: 'added', path: 'docs/now here.md' }, { status: 'removed', path: 'docs/old.md' }]);
});

test('checkPage: the release commit against its page, both ways', (t) => {
  const { git, w } = repo(t);
  w('README.md', 'a\n'); w('docs/old.md', 'old\n');
  git(['add', '.']); git(['commit', '-q', '-m', 'v1.0.0']); git(['tag', 'v1.0.0']);
  w('README.md', 'b\n');
  const files = changedFiles(git, 'v1.0.0');
  w('docs/releases/v1.1.0.md', releaseFilesPage({ version: '1.1.0', previous: '1.0.0', files, manifest }).text);
  git(['add', '.']); git(['commit', '-q', '-m', 'v1.1.0']);
  assert.deepEqual(checkPage(git, '1.0.0', 'HEAD'), { page: 'docs/releases/v1.1.0.md', missing: [], extra: [] });
  // A file changed after the release run, such as the version in package.json: the check names it.
  w('package.json', '{"version":"1.1.0"}\n'); unlinkSync(path.join(git(['rev-parse', '--show-toplevel']).trim(), 'docs/old.md'));
  git(['add', '-A']); git(['commit', '-q', '-m', 'late']);
  assert.deepEqual(checkPage(git, '1.0.0', 'HEAD'), { page: 'docs/releases/v1.1.0.md', missing: ['added package.json', 'removed docs/old.md'], extra: [] });
  assert.match(checkPage(git, '1.0.0', 'v1.0.0').error, /found 0/);
});

test('checkState: the release commit\'s state against the hashes of its own tree, read from git', (t) => {
  const { root, git, w } = repo(t);
  w('.gitattributes', '* text=auto eol=lf\n'); w('README.md', 'a\n');
  git(['add', '.']); git(['commit', '-q', '-m', 'before any release']);
  const kit = { kit: 'k', version: '1.1.0', items: [{ id: 'alpha', kind: 'skill', status: 'shipped' }] };
  w('export.manifest.json', JSON.stringify(kit)); w('catalog/skills/alpha/SKILL.md', 'skill\n'); w('cards/alpha.md', 'card\n');
  const { state } = releaseDiff(root, catalogItemFiles(root, kit), null, { manifest: kit });
  w('tools/export/state.json', JSON.stringify({ version: '1.1.0', ...state }));
  git(['add', '.']); git(['commit', '-q', '-m', 'v1.1.0']);
  assert.deepEqual(checkState(root, 'HEAD'), { differ: [], tree: {} });
  // A card fixed after the release run, and the state not written again: the next release would list the item
  // as changed although the fixed card is what this release ships (v3.5.0's 13 cards).
  w('cards/alpha.md', 'card, fixed\n');
  assert.deepEqual(checkState(root, 'HEAD'), { differ: [], tree: {} }, 'the commit, not the folder');
  git(['commit', '-q', '-am', 'fix the card']);
  const fixed = releaseDiff(root, catalogItemFiles(root, kit), null, { manifest: kit }).state.items['skill:alpha'];
  assert.deepEqual(checkState(root, 'HEAD'), { differ: ['skill:alpha'], tree: { 'skill:alpha': fixed } }, 'with the hash its files give');
  assert.match(checkState(root, 'HEAD~2').error, /no tools\/export\/state\.json/);
  // Last: an older commit read into the checkout's own index would show here as staged changes.
  assert.equal(git(['status', '--porcelain']), '', 'the checkout and its index stay as they were');
});

test('checkState: an agent with its scan record, a practice with its files, and the commits it cannot compare', (t) => {
  const { root, git, w } = repo(t);
  w('.gitattributes', '* text=auto eol=lf\n');
  const kit = { kit: 'k', version: '1.1.0', items: [
    { id: 'beta', kind: 'agent', status: 'shipped' },
    { id: 'front-door', kind: 'practice', status: 'shipped', files: ['templates/front-door'] },
  ] };
  const scans = (findings) => JSON.stringify({ 'agent:beta': { recommendation: 'SAFE', score: 0, findings } });
  w('export.manifest.json', JSON.stringify(kit)); w('catalog/agents/beta.md', 'agent\n'); w('cards/beta.md', 'card\n');
  w('templates/front-door/AGENTS.md', 'front door\n'); w('templates/front-door/notes.md', 'notes\n'); w('cards/front-door.md', 'card\n');
  w('tools/export/scans.json', scans([]));
  const { state } = releaseDiff(root, catalogItemFiles(root, kit), null, { manifest: kit, scans: JSON.parse(scans([])) });
  w('tools/export/state.json', JSON.stringify({ version: '1.1.0', ...state }));
  git(['add', '.']); git(['commit', '-q', '-m', 'v1.1.0']);
  assert.deepEqual(checkState(root, 'HEAD').differ, []);
  // An agent has no SOURCE.md: a new finding in scans.json is a change to it.
  w('tools/export/scans.json', scans([{ rule: 'x' }])); git(['commit', '-q', '-am', 'a finding']);
  assert.deepEqual(checkState(root, 'HEAD').differ, ['agent:beta']);
  // A practice is every file of its folder: one changed file is a change to it.
  w('templates/front-door/notes.md', 'notes, fixed\n'); git(['commit', '-q', '-am', 'fix the template']);
  assert.deepEqual(checkState(root, 'HEAD').differ, ['agent:beta', 'practice:front-door']);
  // An item the state holds and the tree no longer has: it differs, with no hash to write.
  w('tools/export/state.json', JSON.stringify({ version: '1.1.0', ...state, items: { ...state.items, 'skill:gone': 'f00d' } }));
  git(['commit', '-q', '-am', 'an item removed']);
  const gone = checkState(root, 'HEAD');
  assert.ok(gone.differ.includes('skill:gone') && !('skill:gone' in gone.tree), 'no hash for an item the tree lacks');
  // A state in an older form: compared in the new one, every item would differ.
  w('tools/export/state.json', JSON.stringify({ version: '1.0.0', hashes: 'verdict+findings', items: state.items }));
  git(['commit', '-q', '-am', 'an older state']);
  assert.match(checkState(root, 'HEAD').error, /HEAD's state is in the form "verdict\+findings", not "verdict\+findings\+cards"/);
  w('tools/export/state.json', JSON.stringify({ version: '1.0.0', items: state.items })); git(['commit', '-q', '-am', 'the oldest form']);
  assert.match(checkState(root, 'HEAD').error, /HEAD's state has no hashes field \(v3\.3\.0 and earlier\)/);
  w('tools/export/state.json', JSON.stringify({ version: '1.1.0', ...state })); git(['rm', '-q', 'export.manifest.json']);
  git(['commit', '-q', '-am', 'no manifest']);
  assert.match(checkState(root, 'HEAD').error, /HEAD has no export\.manifest\.json with items/);
});

test('the check command: the page matches and the state differs, exit 1; the state command alone, for a commit with no page', (t) => {
  const { root, git, w } = repo(t);
  w('.gitattributes', '* text=auto eol=lf\n'); w('README.md', 'a\n');
  git(['add', '.']); git(['commit', '-q', '-m', 'v1.0.0']); git(['tag', 'v1.0.0']);
  const kit = { kit: 'k', version: '1.1.0', items: [{ id: 'alpha', kind: 'skill', status: 'shipped' }] };
  w('export.manifest.json', JSON.stringify(kit)); w('catalog/skills/alpha/SKILL.md', 'skill\n'); w('cards/alpha.md', 'card\n');
  const { state } = releaseDiff(root, catalogItemFiles(root, kit), null, { manifest: kit });
  w('tools/export/state.json', JSON.stringify({ version: '1.1.0', ...state }));
  w('docs/releases/v1.1.0.md', releaseFilesPage({ version: '1.1.0', previous: '1.0.0', files: changedFiles(git, 'v1.0.0'), manifest: kit }).text);
  git(['add', '.']); git(['commit', '-q', '-m', 'v1.1.0']);
  const out = [];
  t.mock.method(console, 'log', (s) => out.push(s));
  t.mock.method(console, 'error', (s) => out.push(s));
  const run = (...argv) => { out.length = 0; return main(argv, root); };
  assert.equal(run('check', '1.0.0', 'HEAD'), 0, out.join('\n'));
  assert.deepEqual(out, ['docs/releases/v1.1.0.md lists every file HEAD changes since v1.0.0', 'tools/export/state.json matches HEAD']);
  // v3.5.0's case: a card fixed after the release run. The page still lists every file, since the card was
  // added in this release, so only the state says the next release would list the item as changed.
  w('cards/alpha.md', 'card, fixed\n'); git(['commit', '-q', '-am', 'fix the card']); git(['tag', 'v1.1.0']);
  const fixed = releaseDiff(root, catalogItemFiles(root, kit), null, { manifest: kit }).state.items['skill:alpha'];
  assert.equal(run('check', '1.0.0', 'HEAD'), 1);
  assert.deepEqual(out, ['docs/releases/v1.1.0.md lists every file HEAD changes since v1.0.0', `state.json differs from the tree: skill:alpha (its files give ${fixed})`,
    'tools/export/state.json does not match HEAD: release again ("Releasing the same version again" in docs/MAINTAINING.md)']);
  // Published so: v1.1.0 cannot change. MAINTAINING's route fixes its state on main, against the tag's files.
  assert.equal(run('state', 'v1.1.0'), 1);
  assert.deepEqual(out, [`state.json differs from the tree: skill:alpha (its files give ${fixed})`, 'tools/export/state.json does not match v1.1.0']);
  w('tools/export/state.json', JSON.stringify({ version: '1.1.0', ...state, items: { ...state.items, 'skill:alpha': fixed } }));
  git(['commit', '-q', '-am', 'the state holds what v1.1.0 shipped']);
  assert.equal(run('state', 'HEAD', '--files', 'v1.1.0'), 0);
  assert.deepEqual(out, ['tools/export/state.json of HEAD matches the files of v1.1.0']);
  // main moves on: a real change for the next release. Against main's own files it differs, as it must;
  // against the tag's files the fix still matches.
  w('cards/alpha.md', 'card, v1.2.0\n'); git(['commit', '-q', '-am', 'a change for the next release']);
  assert.equal(run('state', 'HEAD'), 1);
  assert.match(out[0], /^state\.json differs from the tree: skill:alpha \(its files give [0-9a-f]{16}\)$/);
  assert.equal(run('state', 'HEAD', '--files', 'v1.1.0'), 0);
  assert.equal(run('state'), 2, 'no commit given');
  assert.equal(run('state', 'HEAD', '--files'), 2, '--files with no commit');
  assert.equal(run('state', '--files', 'v1.1.0'), 2, 'no commit before --files');
});
