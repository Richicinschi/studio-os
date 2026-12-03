// tools/export/test/installed.test.mjs
// Public issues #60 and #30: the install record, adoption/installed.json, written and read by
// tools/installed.mjs; and the receipt it prints, which names kit items only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { recordItem, setCheck, checkSetup, checkText, receipt, readRecord, whereFile, undoPlan, undoPlans, undoItem, undoItems, restoreRemoved, pluginListed, BadInput, SNAPSHOT_MARKETPLACE, KIT_MARKETPLACE } from '../../installed.mjs';

const KIT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const sha = (s) => createHash('sha256').update(s).digest('hex');

function fixture(t) {
  const base = mkdtempSync(path.join(os.tmpdir(), 'kit-installed-'));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const kit = path.join(base, 'kit');
  const setup = path.join(base, 'setup');
  const home = path.join(base, 'home');
  const w = (root, rel, text) => { mkdirSync(path.dirname(path.join(root, rel)), { recursive: true }); writeFileSync(path.join(root, rel), text); };
  w(kit, 'CHANGELOG.md', '# Changelog\n\n## v9.1.0 (2026-11-26)\n\n- x\n\n## v9.0.0 (2026-11-01)\n');
  const features = (h) => JSON.stringify({ modules: [{ id: '01', items: [{ id: 'guard', kind: 'skill', hash: h }, { id: 'memory', kind: 'practice', hash: 'm1' }, { id: 'nohash', kind: 'practice' }, { id: 'skeptic', kind: 'agent', hash: 'a1' }] }], domains: [{ id: 'media', hash: 'd1' }] });
  w(kit, 'catalog/features.json', features('g1'));
  w(setup, '.claude/skills/guard/SKILL.md', 'guard skill\n');
  w(setup, '.claude/skills/guard/run.sh', '#!/bin/sh\necho hi\n');
  w(setup, '.claude/skills/guard/node_modules/x.js', 'never recorded');
  w(setup, '..odd.md', 'a file whose name starts with two dots');
  w(setup, 'CLAUDE.md', '# Front door\n');
  w(setup, '.claude/settings.json', JSON.stringify({ hooks: { PreToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: 'guard' }] }] }, other: 1 }));
  w(home, '.claude/agents/skeptic.md', 'agent\n');
  w(base, 'elsewhere/notes.md', 'outside the setup and the home folder\n');
  return { base, kit, setup, home, w, opts: { kit, home, today: '2026-11-26' }, setFeatures: (h) => w(kit, 'catalog/features.json', features(h)) };
}

test('record writes each file with its SHA-256, each settings key with its value\'s, the kit version and the kit\'s hash', (t) => {
  const f = fixture(t);
  const e = recordItem(f.setup, { id: 'guard', decision: 'adopt', created: ['.claude/skills/guard'], edited: ['CLAUDE.md'], settings: ['.claude/settings.json#hooks.PreToolUse'] }, f.opts);
  assert.equal(e.decision, 'ADOPT');
  assert.equal(e.kitVersion, 'v9.1.0');
  assert.equal(e.kitHash, 'g1');
  assert.equal(e.check, 'pending');
  assert.deepEqual(e.files.map((x) => [x.path, x.how]), [
    ['.claude/skills/guard/SKILL.md', 'created'], ['.claude/skills/guard/run.sh', 'created'], ['CLAUDE.md', 'edited']]);
  assert.deepEqual(e.folders, [{ path: '.claude/skills/guard', how: 'created' }]);
  assert.equal(e.files[0].sha256, sha('guard skill\n'));
  assert.deepEqual(e.settings.map((s) => [s.file, s.key]), [['.claude/settings.json', 'hooks.PreToolUse']]);
  // Paths: under the home folder with ~/ (given as ~/ or in full), outside both in full, a ..name inside.
  assert.equal(recordItem(f.setup, { id: 'skeptic', decision: 'ADAPT', created: ['~/.claude/agents/skeptic.md'] }, f.opts).files[0].path, '~/.claude/agents/skeptic.md');
  assert.equal(recordItem(f.setup, { id: 'x', decision: 'ADAPT', created: [path.join(f.home, '.claude/agents/skeptic.md')] }, f.opts).files[0].path, '~/.claude/agents/skeptic.md');
  assert.equal(recordItem(f.setup, { id: 'y', decision: 'FOLD', edited: [path.join(f.base, 'elsewhere/notes.md')] }, f.opts).files[0].path, path.join(f.base, 'elsewhere/notes.md').split(path.sep).join('/'));
  assert.equal(recordItem(f.setup, { id: 'z', decision: 'ADOPT', created: ['..odd.md'] }, f.opts).files[0].path, '..odd.md');
  // An item's card name, or its scan key, finds the kit's hash; an item the menu does not hold has none.
  assert.equal(recordItem(f.setup, { id: 'agent:skeptic', decision: 'ADOPT' }, f.opts).kitHash, 'a1');
  assert.equal(recordItem(f.setup, { id: 'pack-media', decision: 'ADOPT' }, f.opts).kitHash, 'd1');
  assert.equal(recordItem(f.setup, { id: 'pack:media', decision: 'ADOPT' }, f.opts).kitHash, 'd1');
  assert.equal(recordItem(f.setup, { id: 'x', decision: 'ADOPT' }, f.opts).kitHash, null);
  const skip = recordItem(f.setup, { id: 'memory', decision: 'SKIP' }, f.opts);
  assert.equal(skip.check, 'n/a');
  assert.deepEqual(skip.files, []);
});

test('record refuses bad input: a decision, a path, a key, the kit\'s folder as the setup, and the adoption folder itself', (t) => {
  const f = fixture(t);
  assert.throws(() => recordItem(f.setup, { id: 'guard', decision: 'KEEP' }, f.opts), BadInput);
  assert.throws(() => recordItem(f.setup, { id: 'guard', decision: 'ADOPT', created: ['nope.md'] }, f.opts), /not found: nope\.md/);
  assert.throws(() => recordItem(f.setup, { id: 'guard', decision: 'ADOPT', settings: ['.claude/settings.json#hooks.Stop'] }, f.opts), /no key hooks\.Stop/);
  assert.throws(() => recordItem(f.setup, { id: 'guard', decision: 'ADOPT', settings: ['.claude/settings.json#constructor'] }, f.opts), /no key constructor/);
  assert.throws(() => recordItem(f.setup, { id: 'guard', decision: 'ADOPT', settings: ['.claude/settings.json'] }, f.opts), /<file>#<key>/);
  assert.throws(() => recordItem(f.kit, { id: 'guard', decision: 'ADOPT' }, f.opts), /the kit's folder/);
  f.w(f.setup, 'adoption/spec.md', 'spec');
  assert.throws(() => recordItem(f.setup, { id: 'guard', decision: 'ADOPT', created: ['adoption'] }, f.opts), /in adoption\//);
  f.w(f.setup, '.claude/broken.json', '{ not json');
  assert.throws(() => recordItem(f.setup, { id: 'guard', decision: 'ADOPT', settings: ['.claude/broken.json#a'] }, f.opts), /\.claude\/broken\.json: not valid JSON/);
  f.w(f.setup, 'adoption/installed.json', '{}');
  assert.throws(() => readRecord(f.setup), /not an install record/);
});

test('recording again replaces the entry and makes it the latest; UNDONE leaves no files', (t) => {
  const f = fixture(t);
  recordItem(f.setup, { id: 'guard', decision: 'ADOPT', created: ['CLAUDE.md'] }, f.opts);
  recordItem(f.setup, { id: 'memory', decision: 'ADOPT' }, f.opts);
  recordItem(f.setup, { id: 'guard', decision: 'UNDONE' }, f.opts);
  assert.deepEqual(readRecord(f.setup).items.map((x) => `${x.id} ${x.decision} ${x.files.length} ${x.check}`), ['memory ADOPT 0 pending', 'guard UNDONE 0 n/a']);
  assert.match(checkText(checkSetup(f.setup, f.opts)), /^guard \(UNDONE, 2026-11-26, check n\/a\): nothing written;/m);
});

test('check: unchanged, changed, missing, added, a settings key changed, and a file a later item rewrote is not a change', (t) => {
  const f = fixture(t);
  recordItem(f.setup, { id: 'guard', decision: 'ADOPT', created: ['.claude/skills/guard'], edited: ['CLAUDE.md'], settings: ['.claude/settings.json#hooks.PreToolUse'] }, f.opts);
  let r = checkSetup(f.setup, f.opts);
  assert.equal(r.clean, true);
  assert.match(checkText(r), /^guard \(ADOPT, 2026-11-26, check pending\): 3 files and 1 settings key unchanged since the install; the kit's copy is the same as at the install \(v9\.1\.0\)$/);
  // A later item edits the front door and records it: the guard's entry says who rewrote it.
  f.w(f.setup, 'CLAUDE.md', '# Front door\n\nMemory lives in memory/.\n');
  recordItem(f.setup, { id: 'memory', decision: 'ADAPT', edited: ['CLAUDE.md'] }, f.opts);
  r = checkSetup(f.setup, f.opts);
  assert.equal(r.clean, true);
  const front = r.items[0].parts.find((x) => x.path === 'CLAUDE.md');
  assert.deepEqual([front.state, front.by, front.shared], ['rewritten', 'memory', ['memory']]);
  // Someone edits the script, deletes the skill file, adds a script and changes the hook's command.
  f.w(f.setup, '.claude/skills/guard/run.sh', '#!/bin/sh\necho changed\n');
  unlinkSync(path.join(f.setup, '.claude/skills/guard/SKILL.md'));
  f.w(f.setup, '.claude/skills/guard/extra.sh', 'added later');
  f.w(f.setup, '.claude/settings.json', JSON.stringify({ other: 1, hooks: { PreToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: 'other' }] }] } }));
  r = checkSetup(f.setup, f.opts);
  assert.equal(r.clean, false);
  const text = checkText(r);
  assert.match(text, /^guard \(ADOPT, 2026-11-26, check pending\): 4 files or keys changed, missing or added since the install;/m);
  assert.match(text, /^ {2}missing {2}\.claude\/skills\/guard\/SKILL\.md \(created\)$/m);
  assert.match(text, /^ {2}changed {2}\.claude\/skills\/guard\/run\.sh \(created\)$/m);
  assert.match(text, /^ {2}added {2}\.claude\/skills\/guard\/extra\.sh \(not written by the install\)$/m);
  assert.match(text, /^ {2}changed {2}\.claude\/settings\.json#hooks\.PreToolUse \(settings key\)$/m);
  assert.ok(!/ {2}rewritten/.test(text), 'without ids, unchanged and rewritten parts are not listed');
  // With an id, every file and key of that item is listed: what an undo works from.
  const one = checkText(checkSetup(f.setup, { ...f.opts, ids: ['guard'] }), { all: true });
  assert.match(one, /^ {2}rewritten by memory {2}CLAUDE\.md \(edited\): also recorded by memory$/m);
  assert.ok(!/^memory/m.test(one));
  assert.throws(() => checkSetup(f.setup, { ...f.opts, ids: ['nope'] }), /no item nope/);
});

test('a settings key: key order does not count; a later key holding it explains a change; a later key inside it is named, still a change', (t) => {
  const f = fixture(t);
  recordItem(f.setup, { id: 'guard', decision: 'ADOPT', settings: ['.claude/settings.json#hooks.PreToolUse'] }, f.opts);
  f.w(f.setup, '.claude/settings.json', JSON.stringify({ other: 2, hooks: { PreToolUse: [{ hooks: [{ command: 'guard', type: 'command' }], matcher: 'Bash' }] } }));
  assert.equal(checkSetup(f.setup, f.opts).clean, true);
  // A later item rewrites the whole hooks object and records it: the guard's key is that item's now.
  f.w(f.setup, '.claude/settings.json', JSON.stringify({ hooks: { PreToolUse: [], Stop: [{ hooks: [] }] } }));
  recordItem(f.setup, { id: 'stopper', decision: 'ADOPT', settings: ['.claude/settings.json#hooks'] }, f.opts);
  let r = checkSetup(f.setup, f.opts);
  assert.equal(r.clean, true);
  assert.equal(r.items[0].parts[0].state, 'rewritten');
  assert.equal(r.items[0].parts[0].by, 'stopper');
  // The other way round: an earlier key holds a later one. The later key may explain part of it only.
  recordItem(f.setup, { id: 'wide', decision: 'ADOPT', settings: ['.claude/settings.json#hooks'] }, f.opts);
  f.w(f.setup, '.claude/settings.json', JSON.stringify({ hooks: { PreToolUse: [], Stop: [{ hooks: [{ type: 'command', command: 'x' }] }] } }));
  recordItem(f.setup, { id: 'narrow', decision: 'ADOPT', settings: ['.claude/settings.json#hooks.Stop'] }, f.opts);
  r = checkSetup(f.setup, { ...f.opts, ids: ['wide'] });
  assert.equal(r.clean, false);
  assert.match(checkText(r, { all: true }), /^ {2}changed {2}\.claude\/settings\.json#hooks \(settings key\): narrow wrote hooks\.Stop inside it since; also recorded by guard, stopper, narrow$/m);
});

test('check says when the kit\'s copy changed since the install, and when there is nothing to compare', (t) => {
  const f = fixture(t);
  recordItem(f.setup, { id: 'guard', decision: 'ADOPT' }, f.opts);
  recordItem(f.setup, { id: 'nohash', decision: 'ADOPT' }, f.opts);
  recordItem(f.setup, { id: 'pack-media', decision: 'ADOPT' }, f.opts);
  f.setFeatures('g2');
  f.w(f.kit, 'CHANGELOG.md', '# Changelog\n\n## v9.2.0 (2026-12-20)\n\n- guard changed\n\n## v9.1.0 (2026-11-26)\n');
  const r = checkSetup(f.setup, f.opts);
  assert.deepEqual(r.items.map((x) => `${x.id} ${x.kit}`), ['guard changed', 'nohash unknown', 'pack-media same']);
  assert.match(checkText(r), /^guard .*the kit's copy changed since v9\.1\.0 \(now v9\.2\.0\)$/m);
  assert.match(checkText(r), /^nohash .*no kit hash to compare/m);
});

test('the receipt names kit items, counts and a duration only: never a path, a date or an item from outside the kit', (t) => {
  const f = fixture(t);
  assert.match(receipt(f.setup, { kit: f.kit }), /^- Time: not known \(fewer than two files in adoption\/\)\.$/m);
  recordItem(f.setup, { id: 'guard', decision: 'ADOPT', created: ['.claude/skills/guard'], settings: ['.claude/settings.json#hooks'] }, f.opts);
  recordItem(f.setup, { id: 'memory', decision: 'SKIP' }, f.opts);
  recordItem(f.setup, { id: 'acme-client-tool', decision: 'ADAPT', created: ['CLAUDE.md'] }, f.opts);
  recordItem(f.setup, { id: 'pack-media', decision: 'FOLD' }, f.opts);
  setCheck(f.setup, 'guard', 'fail', { kit: f.kit });
  setCheck(f.setup, 'acme-client-tool', 'fail', { kit: f.kit });
  assert.throws(() => setCheck(f.setup, 'guard', 'ok', { kit: f.kit }), BadInput);
  f.w(f.setup, 'adoption/handoff-2026-11-26.md', 'note');
  f.w(f.setup, 'adoption/spec.md', 'Data rules: nothing leaves Acme Corp.');
  const text = receipt(f.setup, { kit: f.kit });
  assert.match(text, /^- Kit: v9\.1\.0 \(installs recorded under v9\.1\.0\)\.$/m);
  assert.match(text, /^- Items recorded: 4\. Adopted 1, adapted 1, folded 1, skipped 1, undone 0\. From outside the kit: 1, not named here\.$/m);
  assert.match(text, /^- Kit items taken: guard \(adopted\), pack-media \(folded\)\.$/m);
  assert.match(text, /^- Kit items skipped: memory\.$/m);
  assert.match(text, /^- Checks: 0 passed, 2 failed \(guard, and 1 from outside the kit\), 1 pending\.$/m);
  assert.match(text, /^- Written: 3 files and 1 settings key\.$/m);
  assert.match(text, /^- Time: about \d+ minutes between the earliest and the latest last change of the files in adoption\//m);
  assert.match(text, /^- Sittings: 1 handoff note in adoption\/\.$/m);
  for (const secret of ['acme', 'Acme', 'CLAUDE.md', '.claude', f.setup, 'settings.json', '2026-11-26']) assert.ok(!text.includes(secret), `the receipt holds ${secret}`);
  setCheck(f.setup, 'guard', 'pass', { kit: f.kit });
  assert.match(receipt(f.setup, { kit: f.kit }), /^- Checks: 1 passed, 1 failed \(1 from outside the kit\), 1 pending\.$/m);
});

test('the command line: check exits 0 when clean, 1 on a change, 2 on bad input or a broken record; it never writes into the kit', (t) => {
  const f = fixture(t);
  const run = (...a) => spawnSync(process.execPath, [path.join(KIT, 'tools/installed.mjs'), ...a], { encoding: 'utf8' });
  let r = run('record', f.setup, 'guard', 'ADOPT', '--created', '.claude/skills/guard/run.sh', '--setting', '.claude/settings.json#hooks');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^recorded guard: ADOPT, 1 file \(1 created, 0 edited\), 1 settings key, kit v\d+\.\d+\.\d+/);
  assert.equal(run('check', f.setup).status, 0);
  f.w(f.setup, '.claude/skills/guard/run.sh', 'changed');
  r = run('check', f.setup, 'guard');
  assert.equal(r.status, 1);
  assert.match(r.stdout, / {2}changed {2}\.claude\/skills\/guard\/run\.sh \(created\)/);
  assert.match(r.stdout, / {2}unchanged {2}\.claude\/settings\.json#hooks \(settings key\)/);
  assert.equal(run('checked', f.setup, 'guard', 'pass').status, 0);
  assert.match(run('receipt', f.setup).stdout, /^## Adoption receipt/);
  for (const args of [['record', f.setup, 'guard', 'KEEP'], ['check', path.join(f.setup, 'nope')], ['record', f.setup, 'guard', 'ADOPT', '--copied', 'x'],
    ['record', f.setup, 'guard', 'ADOPT', '--constructor', 'x'], ['bogus', f.setup], ['record', KIT, 'guard', 'ADOPT'], ['check', path.join(KIT, 'docs')]]) {
    r = run(...args);
    assert.equal(r.status, 2, args.join(' '));
    assert.match(r.stderr, /^error: /);
    assert.ok(!/\n {4}at /.test(r.stderr), 'no stack trace');
  }
  f.w(f.setup, 'adoption/installed.json', '{"items": "no"}');
  assert.equal(run('check', f.setup).status, 2);
  f.w(f.setup, 'adoption/installed.json', '{ broken');
  r = run('check', f.setup);
  assert.equal(r.status, 2);
  assert.match(r.stderr, /adoption\/installed\.json: not valid JSON/);
});

test('where prints an item\'s recorded file by name, as an absolute path with /, and refuses a name two files share', (t) => {
  const f = fixture(t);
  recordItem(f.setup, { id: 'guard', decision: 'ADOPT', created: ['.claude/skills/guard'] }, f.opts);
  assert.equal(whereFile(f.setup, 'guard', 'run.sh', f.opts), path.join(f.setup, '.claude/skills/guard/run.sh').split(path.sep).join('/'));
  assert.equal(whereFile(f.setup, 'guard', 'guard/SKILL.md', f.opts), path.join(f.setup, '.claude/skills/guard/SKILL.md').split(path.sep).join('/'));
  assert.throws(() => whereFile(f.setup, 'guard', 'nope.sh', f.opts), /no file nope\.sh recorded for guard/);
  assert.throws(() => whereFile(f.setup, 'other', 'run.sh', f.opts), /no item other/);
  f.w(f.setup, 'p/a/SKILL.md', 'a');
  f.w(f.setup, 'p/b/SKILL.md', 'b');
  recordItem(f.setup, { id: 'two', decision: 'ADOPT', created: ['p'] }, f.opts);
  assert.throws(() => whereFile(f.setup, 'two', 'SKILL.md', f.opts), /2 files named SKILL\.md are recorded for two: give more of the path/);
  assert.equal(whereFile(f.setup, 'two', 'b/SKILL.md', f.opts), path.join(f.setup, 'p/b/SKILL.md').split(path.sep).join('/'));
});

test('undo removes what the install created and the folders the record names, never a folder above them', (t) => {
  const f = fixture(t);
  const tree = () => readdirSync(f.setup, { recursive: true }).map((r) => String(r).split(path.sep).join('/')).filter((r) => !r.startsWith('adoption')).sort();
  // A folder the person made before, empty: the install puts an agent in it, and the undo must leave it.
  mkdirSync(path.join(f.setup, '.claude/agents'), { recursive: true });
  const before = tree();
  f.w(f.setup, '.claude/skills/new-one/SKILL.md', 'new');
  f.w(f.setup, '.claude/skills/new-one/scripts/a.sh', 'a');
  f.w(f.setup, '.claude/agents/helper.md', 'agent');
  f.w(f.setup, 'CLAUDE.md', '# Front door\n\nUse new-one.\n');
  recordItem(f.setup, { id: 'new-one', decision: 'ADOPT', created: ['.claude/skills/new-one', '.claude/agents/helper.md'], edited: ['CLAUDE.md'], settings: ['.claude/settings.json#hooks'] }, f.opts);
  recordItem(f.setup, { id: 'skeptic', decision: 'ADOPT', created: ['~/.claude/agents/skeptic.md'] }, f.opts);
  const plan = undoPlan(f.setup, 'new-one', f.opts);
  assert.deepEqual(plan.remove, ['.claude/skills/new-one/SKILL.md', '.claude/skills/new-one/scripts/a.sh', '.claude/agents/helper.md']);
  assert.deepEqual(plan.keep.map((l) => l.name), ['CLAUDE.md', '.claude/settings.json#hooks (settings key)']);
  assert.ok(existsSync(path.join(f.setup, '.claude/skills/new-one/SKILL.md')), 'a plan removes nothing');
  const done = undoItem(f.setup, 'new-one', f.opts);
  assert.deepEqual(done.removed, ['.claude/skills/new-one/SKILL.md', '.claude/skills/new-one/scripts/a.sh', '.claude/agents/helper.md', '.claude/skills/new-one/']);
  assert.equal(done.undone, false, 'not UNDONE while the card\'s Undo has work left');
  assert.equal(readRecord(f.setup).items.find((x) => x.id === 'new-one').decision, 'ADOPT');
  assert.ok(existsSync(path.join(f.setup, '.claude/agents')), 'the folder the person made stays, though empty');
  assert.ok(existsSync(path.join(f.setup, '.claude/skills/guard/SKILL.md')), 'files no record names stay');
  // Outside the setup only the recorded file goes: the agents folder above it stays, though empty.
  undoItem(f.setup, 'skeptic', f.opts);
  assert.ok(!existsSync(path.join(f.home, '.claude/agents/skeptic.md')));
  assert.ok(existsSync(path.join(f.home, '.claude/agents')));
  assert.equal(readRecord(f.setup).items.find((x) => x.id === 'skeptic').decision, 'UNDONE');
  assert.deepEqual(tree().filter((r) => r !== 'CLAUDE.md'), before.filter((r) => r !== 'CLAUDE.md'), 'every other path as before');
});

test('undo removes a folder made with --made once empty; it leaves a changed, added or shared file and a folder that is not empty', (t) => {
  const f = fixture(t);
  f.w(f.setup, 'tools/one/a.md', 'a');
  f.w(f.setup, 'tools/one/b.md', 'b');
  f.w(f.setup, 'tools/one/c.md', 'c');
  recordItem(f.setup, { id: 'one', decision: 'ADOPT', created: ['tools/one'], made: ['tools'] }, f.opts);
  recordItem(f.setup, { id: 'two', decision: 'ADOPT', created: ['tools/one/c.md'] }, f.opts);
  assert.deepEqual(checkSetup(f.setup, f.opts).items[0].parts.filter((p) => p.state === 'added'), [], 'a made folder is not this item\'s');
  f.w(f.setup, 'tools/one/a.md', 'edited');
  f.w(f.setup, 'tools/one/d.md', 'added');
  let done = undoItem(f.setup, 'one', f.opts);
  assert.deepEqual(done.removed, ['tools/one/b.md']);
  assert.deepEqual(done.keep.map((l) => [l.name, l.why.split(':')[0]]), [
    ['tools/one/a.md', 'changed since the install'], ['tools/one/c.md', 'also written by two'], ['tools/one/d.md', 'added since the install'],
    ['tools/one/', 'not empty'], ['tools/', 'not empty']]);
  for (const p of ['a.md', 'c.md', 'd.md']) unlinkSync(path.join(f.setup, 'tools/one', p));
  // A name the record never lists, such as the one Finder writes, keeps the folder and the item open.
  f.w(f.setup, 'tools/one/.DS_Store', 'x');
  recordItem(f.setup, { id: 'two', decision: 'UNDONE' }, f.opts);
  done = undoItem(f.setup, 'one', f.opts);
  assert.equal(done.undone, false);
  assert.match(done.keep.map((l) => `${l.name} ${l.why}`).join('\n'), /^tools\/one\/ not empty: it holds \.DS_Store/m);
  unlinkSync(path.join(f.setup, 'tools/one/.DS_Store'));
  done = undoItem(f.setup, 'one', f.opts);
  assert.deepEqual(done.removed, ['tools/one/', 'tools/']);
  assert.equal(done.undone, true);
  assert.ok(existsSync(f.setup));
  assert.throws(() => undoItem(f.setup, 'one', f.opts), /nothing to undo: one is recorded as UNDONE/);
  recordItem(f.setup, { id: 'skipped', decision: 'SKIP' }, f.opts);
  assert.throws(() => undoPlan(f.setup, 'skipped', f.opts), /nothing to undo: skipped is recorded as SKIP/);
});

test('undo never removes through a link: a file a junction or symlink leads to stays, outside the setup too', (t) => {
  const f = fixture(t);
  const shared = path.join(f.base, 'shared/x');
  f.w(f.base, 'shared/x/SKILL.md', 'shared');
  mkdirSync(path.join(f.setup, '.claude/skills'), { recursive: true });
  try {
    symlinkSync(shared, path.join(f.setup, '.claude/skills/x'), 'junction');
  } catch (e) {
    t.skip(`a link cannot be made here: ${e.code}`);
    return;
  }
  recordItem(f.setup, { id: 'x', decision: 'ADOPT', created: ['.claude/skills/x'] }, f.opts);
  const done = undoItem(f.setup, 'x', f.opts);
  assert.deepEqual(done.removed, []);
  assert.match(done.keep.map((l) => `${l.name} ${l.why}`).join('\n'), /^\.claude\/skills\/x\/SKILL\.md reached through a link/m);
  assert.ok(existsSync(path.join(shared, 'SKILL.md')), 'the file outside the setup is untouched');
  assert.ok(lstatSync(path.join(f.setup, '.claude/skills/x')).isSymbolicLink(), 'the link stays');
});

test('undo on the command line prints a plan without --yes and acts only with it, printing what it removed', (t) => {
  const f = fixture(t);
  const run = (...a) => spawnSync(process.execPath, [path.join(KIT, 'tools/installed.mjs'), ...a], { encoding: 'utf8' });
  f.w(f.setup, 'x/a.md', 'a');
  assert.equal(run('record', f.setup, 'one', 'ADOPT', '--created', 'x').status, 0);
  let r = run('undo', f.setup, 'one');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^one:\n {2}remove: x\/a\.md\n {2}remove once empty: x\/$/m);
  assert.match(r.stdout, /^nothing removed: add --yes, after their yes$/m);
  assert.ok(existsSync(path.join(f.setup, 'x/a.md')));
  r = run('undo', f.setup, 'one', '--yes');
  assert.match(r.stdout, /^one:\n {2}moved aside: x\/a\.md\n {2}removed, empty: x\/\none: recorded as UNDONE$/m);
  assert.match(r.stdout, /^moved aside to adoption\/removed\/\d{8}-\d{6}\/; to put it back: node tools\/installed\.mjs restore ".+" \d{8}-\d{6} --yes$/m);
  assert.ok(!existsSync(path.join(f.setup, 'x')));
  assert.equal(run('undo', f.setup, 'one', '--force').status, 2);
  assert.equal(run('undo', f.setup, 'one', '--yes').status, 2, 'an undone item has nothing to undo');
  assert.equal(run('where', f.setup, 'one', 'a.md').status, 2, 'an undone item has no files');
});

// v4.0.0: a domain installed as a Claude Code plugin. The record holds the plugin, its version and its
// scope, never its files: Claude Code keeps those, and `claude plugin uninstall` takes them out.
const PLUGIN = { id: 'pack-media', decision: 'ADOPT', plugin: 'media@my-studio-os', pluginVersion: '4.0.0', scope: 'user' };
const runCli = (...a) => spawnSync(process.execPath, [path.join(KIT, 'tools/installed.mjs'), ...a], { encoding: 'utf8' });

test('a plugin entry is recorded with its id, version and scope, and no files', (t) => {
  const f = fixture(t);
  const e = recordItem(f.setup, PLUGIN, f.opts);
  assert.deepEqual([e.plugin, e.pluginVersion, e.scope, e.files, e.folders, e.settings, e.kitHash, e.check], ['media@my-studio-os', '4.0.0', 'user', [], [], [], 'd1', 'pending']);
  assert.equal(recordItem(f.setup, { ...PLUGIN, scope: undefined }, f.opts).scope, 'user', 'user scope, as claude plugin install has it');
  assert.equal(recordItem(f.setup, { ...PLUGIN, scope: 'project' }, f.opts).scope, 'project');
  assert.equal(recordItem(f.setup, { id: 'guard', decision: 'ADOPT' }, f.opts).plugin, undefined, 'an entry with files has no plugin key');
  for (const [bad, why] of [
    [{ plugin: 'media' }, /a plugin is <name>@<marketplace>/],
    [{ pluginVersion: undefined }, /--plugin-version/],
    [{ pluginVersion: 'latest' }, /--plugin-version/],
    [{ scope: 'global' }, /scope must be one of user, project, local/],
    [{ created: ['CLAUDE.md'] }, /a plugin entry records no files/],
    [{ settings: ['.claude/settings.json#hooks'] }, /a plugin entry records no files/],
    [{ decision: 'ADAPT' }, /a plugin is adopted as it is/],
  ]) assert.throws(() => recordItem(f.setup, { ...PLUGIN, ...bad }, f.opts), why, JSON.stringify(bad));
  assert.throws(() => recordItem(f.setup, { id: 'guard', decision: 'ADOPT', pluginVersion: '4.0.0' }, f.opts), /only with a plugin/);
  assert.throws(() => recordItem(f.setup, { id: 'guard', decision: 'ADOPT', scope: 'user' }, f.opts), /only with a plugin/);
  // The command line, as a domain card writes it.
  const r = runCli('record', f.setup, 'pack-media', 'ADOPT', '--plugin', 'media@my-studio-os', '--plugin-version', '4.0.0', '--scope', 'user');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^recorded pack-media: ADOPT, the plugin media@my-studio-os 4\.0\.0 \(user scope\), kit v\d+\.\d+\.\d+/);
  assert.equal(runCli('record', f.setup, 'pack-media', 'ADOPT', '--plugin', 'a@b', '--plugin', 'c@d', '--plugin-version', '1.0.0').status, 2, 'one plugin per entry');
});

test('undo of a plugin entry removes no file and prints the uninstall command', (t) => {
  const f = fixture(t);
  recordItem(f.setup, { ...PLUGIN, scope: 'project' }, f.opts);
  const plan = undoPlan(f.setup, 'pack-media', f.opts);
  assert.deepEqual([plan.remove, plan.folders, plan.commands], [[], [], ['claude plugin uninstall media@my-studio-os --scope project --keep-data']]);
  const r = runCli('undo', f.setup, 'pack-media');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^pack-media:\n {2}run in the setup folder: claude plugin uninstall media@my-studio-os --scope project --keep-data$/m);
  assert.match(r.stdout, /^nothing removed: add --yes, after their yes$/m);
});

test('a plugin entry is recorded UNDONE only once the plugin list shows it gone', (t) => {
  const f = fixture(t);
  recordItem(f.setup, PLUGIN, f.opts);
  const list = (entries) => { f.w(f.base, 'list.json', JSON.stringify(entries)); return path.join(f.base, 'list.json'); };
  const decision = () => readRecord(f.setup).items.find((x) => x.id === 'pack-media').decision;
  // Without the list nothing says the uninstall ran.
  let r = runCli('undo', f.setup, 'pack-media', '--yes');
  assert.equal(r.status, 1, r.stderr);
  assert.match(r.stdout, /--plugins-json/);
  assert.equal(decision(), 'ADOPT');
  // Still listed, enabled or not: not undone.
  for (const enabled of [true, false]) {
    r = runCli('undo', f.setup, 'pack-media', '--yes', '--plugins-json', list([{ id: 'media@my-studio-os', scope: 'user', enabled, installPath: path.join(f.home, '.claude/plugins/cache/studio-os/media/4.0.0') }]));
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /media@my-studio-os is still installed \(user scope\)/);
    assert.equal(decision(), 'ADOPT');
  }
  assert.equal(runCli('undo', f.setup, 'pack-media', '--yes', '--plugins-json', list({ plugins: [] })).status, 2, 'a list that is not claude plugin list --json');
  // Gone from the user scope; another scope's install and other plugins do not count.
  r = runCli('undo', f.setup, 'pack-media', '--yes', '--plugins-json', list([
    { id: 'media@my-studio-os', scope: 'project', enabled: false, installPath: 'x', projectPath: path.join(f.base, 'other-repo') },
    { id: 'tools@my-studio-os', scope: 'user', enabled: true, installPath: 'y' }]));
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /^pack-media: recorded as UNDONE$/m);
  assert.equal(decision(), 'UNDONE');
});

test('a project-scope plugin counts as gone only when no row of this setup lists it, however its path is spelt', (t) => {
  const f = fixture(t);
  recordItem(f.setup, { ...PLUGIN, scope: 'project' }, f.opts);
  mkdirSync(path.join(f.base, 'other-repo'));
  const row = (projectPath) => [{ id: 'media@my-studio-os', scope: 'project', enabled: true, installPath: 'x', projectPath }];
  // Another repository's install: gone from this setup.
  assert.equal(pluginListed(row(path.join(f.base, 'other-repo')), { plugin: 'media@my-studio-os', scope: 'project' }, f.setup), false);
  // This setup, spelt as claude prints it or with another case where the system ignores case: still installed.
  assert.equal(pluginListed(row(f.setup), { plugin: 'media@my-studio-os', scope: 'project' }, f.setup), true);
  if (process.platform === 'win32') assert.equal(pluginListed(row(f.setup.toUpperCase()), { plugin: 'media@my-studio-os', scope: 'project' }, f.setup.toLowerCase()), true);
  // A path that cannot be resolved is never taken for gone.
  assert.equal(pluginListed(row(path.join(f.base, 'nowhere')), { plugin: 'media@my-studio-os', scope: 'project' }, f.setup), true);
});

test('update mode sees a newer plugin: check compares the recorded version with the kit\'s plugin.json, not the card', (t) => {
  const f = fixture(t);
  recordItem(f.setup, PLUGIN, f.opts);
  const kitPlugin = (v) => f.w(f.kit, 'plugins/media/.claude-plugin/plugin.json', JSON.stringify({ name: 'media', version: v }));
  assert.equal(checkSetup(f.setup, f.opts).items[0].kit, 'unknown', 'a kit without the plugin has nothing to compare');
  kitPlugin('4.0.0');
  f.setFeatures('g2');
  let r = checkSetup(f.setup, f.opts);
  assert.equal(r.items[0].kit, 'same', 'a change elsewhere in the domain (its card) keeps the plugin as it was');
  assert.equal(r.clean, true);
  assert.match(checkText(r), /^pack-media \(ADOPT, 2026-11-26, check pending\): the plugin media@my-studio-os 4\.0\.0, user scope; the kit's plugin is the version installed \(4\.0\.0\);/m);
  kitPlugin('4.1.0');
  r = checkSetup(f.setup, f.opts);
  assert.equal(r.items[0].kit, 'changed');
  assert.match(checkText(r), /the kit's plugin is another version than the one installed \(installed 4\.0\.0, the kit's is 4\.1\.0\)/m);
  // A plugin from the kit's own marketplace, studio-os (the kit folder or GitHub added as a marketplace), is not
  // a snapshot install: nothing to compare.
  recordItem(f.setup, { ...PLUGIN, plugin: 'media@studio-os' }, f.opts);
  assert.equal(checkSetup(f.setup, f.opts).items[0].kit, 'unknown');
});

// The snapshot's marketplace can be repointed after the install (a later `marketplace add` under its name), and
// a plugin of the same name can come from elsewhere: check reads where Claude Code loads the plugin from.
test('check flags a plugin that does not load from its snapshot folder, given the plugin list', (t) => {
  const f = fixture(t);
  recordItem(f.setup, PLUGIN, f.opts);
  const snap = path.join(f.setup, 'adoption/plugins/plugins/media');
  mkdirSync(snap, { recursive: true });
  const list = (entries) => { f.w(f.base, 'list.json', JSON.stringify(entries)); return path.join(f.base, 'list.json'); };
  const row = (over) => [{ id: 'media@my-studio-os', scope: 'user', enabled: true, installPath: path.join(f.home, 'cache/media'), readFromFolder: snap, ...over }];
  // Without the list: said, not flagged.
  let r = checkSetup(f.setup, f.opts);
  assert.equal(r.items[0].loads.state, 'not checked');
  assert.equal(r.clean, true);
  assert.match(checkText(r), /; where it loads from was not checked: give --plugins-json <a file holding what `claude plugin list --json` prints in the setup>$/m);
  // From its snapshot folder, spelt with / or another case where the system ignores case: clean.
  for (const p of [snap, snap.split(path.sep).join('/'), ...(process.platform === 'win32' ? [snap.toUpperCase()] : [])]) {
    r = checkSetup(f.setup, { ...f.opts, pluginList: row({ readFromFolder: p }) });
    assert.equal(r.items[0].loads.state, 'snapshot', p);
    assert.equal(r.clean, true, p);
  }
  assert.match(checkText(r), /; it loads from its snapshot folder$/m);
  // From the kit folder, or with no readFromFolder (a copy in the plugin cache): flagged.
  const kitFolder = path.join(f.kit, 'plugins/media');
  mkdirSync(kitFolder, { recursive: true });
  for (const [over, shown] of [[{ readFromFolder: kitFolder }, kitFolder], [{ readFromFolder: undefined }, path.join(f.home, 'cache/media')]]) {
    r = checkSetup(f.setup, { ...f.opts, pluginList: row(over) });
    assert.equal(r.items[0].loads.state, 'elsewhere', JSON.stringify(over));
    assert.equal(r.clean, false);
    assert.ok(checkText(r).includes(`; it loads from ${shown.split(path.sep).join('/')}, not from its snapshot folder ${snap.split(path.sep).join('/')}`), checkText(r));
  }
  // Not listed, or not enabled here: flagged.
  for (const l of [[], row({ enabled: false }), row({ id: 'media@studio-os' })]) {
    r = checkSetup(f.setup, { ...f.opts, pluginList: l });
    assert.equal(r.items[0].loads.state, 'not loaded', JSON.stringify(l));
    assert.equal(r.clean, false);
    assert.match(checkText(r), /; Claude Code does not load media@my-studio-os in the setup \(not listed, or not enabled\)$/m);
  }
  // A snapshot folder that is gone counts as elsewhere, never as the same place, even named as itself.
  rmSync(snap, { recursive: true });
  r = checkSetup(f.setup, { ...f.opts, pluginList: row({ readFromFolder: snap }) });
  assert.equal(r.items[0].loads.state, 'elsewhere');
  // The command line reads the list from --plugins-json, and exits 1 on a flag.
  mkdirSync(snap, { recursive: true });
  let c = runCli('check', f.setup, '--plugins-json', list(row({ readFromFolder: kitFolder })));
  assert.equal(c.status, 1, c.stdout + c.stderr);
  assert.match(c.stdout, /not from its snapshot folder/);
  c = runCli('check', f.setup, 'pack-media', '--plugins-json', list(row({})));
  assert.match(c.stdout, /it loads from its snapshot folder/);
  assert.equal(runCli('check', f.setup, '--plugins-json', list({ plugins: [] })).status, 2, 'a list that is not claude plugin list --json');
});

// Only a kit plugin, from the snapshot's marketplace, has a snapshot folder: a plugin from outside the kit, or a
// record from before the rename (the kit's own marketplace), gets no verdict on where it loads from.
test('check reads where a plugin loads from only for the snapshot\'s marketplace', (t) => {
  const f = fixture(t);
  recordItem(f.setup, { ...PLUGIN, plugin: 'media@studio-os' }, f.opts);
  recordItem(f.setup, { id: 'acme-tool', decision: 'ADOPT', plugin: 'acme@acme-market', pluginVersion: '1.0.0' }, f.opts);
  const r = checkSetup(f.setup, { ...f.opts, pluginList: [] });
  assert.deepEqual(r.items.map((it) => it.loads), [undefined, undefined]);
  assert.equal(r.clean, true);
  assert.equal(/loads from|does not load|was not checked/.test(checkText(r)), false, checkText(r));
});

test('the snapshot\'s marketplace and the kit\'s own have two names', () => {
  assert.notEqual(SNAPSHOT_MARKETPLACE, KIT_MARKETPLACE);
  assert.equal(JSON.parse(readFileSync(path.join(KIT, '.claude-plugin/marketplace.json'), 'utf8')).name, KIT_MARKETPLACE);
});

test('the receipt names the plugin by kit item, never by path or by an outside plugin\'s name', (t) => {
  const f = fixture(t);
  recordItem(f.setup, PLUGIN, f.opts);
  recordItem(f.setup, { id: 'acme-client-tool', decision: 'ADOPT', plugin: 'acme-client@acme-market', pluginVersion: '1.0.0' }, f.opts);
  const text = receipt(f.setup, { kit: f.kit });
  assert.match(text, /^- Kit items taken: pack-media \(adopted as a plugin\)\.$/m);
  assert.match(text, /^- Items recorded: 2\. Adopted 2,/m);
  for (const secret of ['acme', '@', '.claude', 'cache', f.home]) assert.ok(!text.includes(secret), `the receipt holds ${secret}`);
});

// R8: an uninstall that previews, keeps the person's work and can be undone. An undo moves what it takes
// out to adoption/removed/<stamp>/ with the record as it was, and `restore` puts it back.
const NOW = new Date(2026, 11, 2, 14, 5, 9);
const STAMP = '20261202-140509';

// Every path under a folder, a file with its hash, adoption/removed/ left out.
const treeOf = (root) => readdirSync(root, { recursive: true }).map((r) => String(r).split(path.sep).join('/'))
  .filter((r) => r !== 'adoption/removed' && !r.startsWith('adoption/removed/')).sort()
  .map((r) => (statSync(path.join(root, r)).isDirectory() ? `${r}/` : `${r} ${sha(readFileSync(path.join(root, r)))}`));

// A setup with several items: a skill folder with a folder made to hold it, an agent in the home folder,
// a file two items wrote, a file an item outside an undo set also wrote, an edited front door, a key, a plugin.
function adopted(t) {
  const f = fixture(t);
  f.w(f.setup, 'tools/one/a.md', 'a');
  f.w(f.setup, 'tools/one/sub/b.md', 'b');
  recordItem(f.setup, { id: 'one', decision: 'ADOPT', created: ['tools/one'], made: ['tools'] }, f.opts);
  recordItem(f.setup, { id: 'skeptic', decision: 'ADOPT', created: ['~/.claude/agents/skeptic.md'] }, f.opts);
  f.w(f.setup, 'both.md', 'first');
  recordItem(f.setup, { id: 'p1', decision: 'ADOPT', created: ['both.md'] }, f.opts);
  f.w(f.setup, 'both.md', 'second');
  recordItem(f.setup, { id: 'p2', decision: 'ADOPT', created: ['both.md'] }, f.opts);
  f.w(f.setup, 'q.md', 'q');
  recordItem(f.setup, { id: 'q', decision: 'ADOPT', created: ['q.md'] }, f.opts);
  recordItem(f.setup, { id: 'r', decision: 'ADOPT', created: ['q.md'] }, f.opts);
  f.w(f.setup, 'CLAUDE.md', '# Front door\n\nUse the guard.\n');
  recordItem(f.setup, { id: 'guard', decision: 'ADOPT', edited: ['CLAUDE.md'], settings: ['.claude/settings.json#hooks'] }, f.opts);
  recordItem(f.setup, PLUGIN, f.opts);
  return f;
}
const opts6 = (f, extra = {}) => ({ ...f.opts, now: () => NOW, ...extra });
const removedDir = (f, stamp = STAMP) => path.join(f.setup, 'adoption/removed', stamp);

// The command line with the fixture's home folder, so ~/ never reaches the real one.
const runAt = (f, ...a) => spawnSync(process.execPath, [path.join(KIT, 'tools/installed.mjs'), ...a], { encoding: 'utf8', env: { ...process.env, HOME: f.home, USERPROFILE: f.home } });

test('the preview writes nothing, and names per item what goes, what is kept and the commands to run', (t) => {
  const f = adopted(t);
  const before = treeOf(f.setup);
  const homeBefore = treeOf(f.home);
  const r = runAt(f, 'undo', f.setup, '--all');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^skeptic:\n {2}remove: ~\/\.claude\/agents\/skeptic\.md$/m, 'the home folder is the fixture\'s');
  assert.deepEqual(treeOf(f.setup), before);
  assert.deepEqual(treeOf(f.home), homeBefore);
  assert.ok(!existsSync(path.join(f.setup, 'adoption/removed')));
  assert.match(r.stdout, /^one:\n {2}remove: tools\/one\/a\.md\n {2}remove: tools\/one\/sub\/b\.md\n {2}remove once empty: tools\/one\/\n {2}remove once empty: tools\/$/m);
  assert.match(r.stdout, /^guard:\n {2}kept: CLAUDE\.md: edited, not created/m);
  assert.match(r.stdout, /^ {2}kept: \.claude\/settings\.json#hooks \(settings key\): a settings key/m);
  assert.match(r.stdout, /^pack-media:\n {2}run in the setup folder: claude plugin uninstall media@my-studio-os --scope user --keep-data$/m);
  assert.match(r.stdout, /^nothing removed: add --yes, after their yes$/m);
  assert.equal(runAt(f, 'undo', f.setup).status, 2, 'an item or --all');
  assert.equal(runAt(f, 'undo', f.setup, 'one', '--all').status, 2, 'not both');
});

test('--yes moves, never deletes: each file is in the stamp folder with the manifest\'s hash, the manifest written before the move', (t) => {
  const f = adopted(t);
  const want = { 'tools/one/a.md': sha('a'), 'tools/one/sub/b.md': sha('b') };
  const done = undoItems(f.setup, ['one'], opts6(f));
  assert.equal(done.stamp, STAMP);
  const manifest = JSON.parse(readFileSync(path.join(removedDir(f), 'manifest.json'), 'utf8'));
  assert.deepEqual(manifest.files.map((x) => [x.path, x.sha256, x.item]), Object.entries(want).map(([p, h]) => [p, h, 'one']));
  for (const x of manifest.files) {
    assert.equal(sha(readFileSync(path.join(removedDir(f), x.at))), x.sha256);
    assert.ok(!existsSync(path.join(f.setup, x.path)));
  }
  assert.deepEqual(manifest.folders.map((x) => x.path), ['tools/one/sub', 'tools/one', 'tools']);
  assert.equal(readFileSync(path.join(removedDir(f), 'installed.json'), 'utf8').includes('"id": "one"'), true, 'the record as it was');
  // A move that fails half-way: the manifest already names the file, which stays where it was.
  const g = adopted(t);
  let calls = 0;
  const move = (from, to, hash) => { calls += 1; if (calls === 2) throw new Error('disk full'); mkdirSync(path.dirname(to), { recursive: true }); copyFileSync(from, to); assert.equal(sha(readFileSync(to)), hash); unlinkSync(from); };
  assert.throws(() => undoItems(g.setup, ['one'], opts6(g, { move })), /disk full/);
  const half = JSON.parse(readFileSync(path.join(removedDir(g), 'manifest.json'), 'utf8'));
  assert.deepEqual(half.files.map((x) => x.path), ['tools/one/a.md', 'tools/one/sub/b.md']);
  assert.ok(existsSync(path.join(removedDir(g), 'setup/tools/one/a.md')));
  assert.ok(existsSync(path.join(g.setup, 'tools/one/sub/b.md')), 'the file whose move failed is in place');
  restoreRemoved(g.setup, STAMP, { home: g.home, yes: true });
  assert.equal(readFileSync(path.join(g.setup, 'tools/one/a.md'), 'utf8'), 'a');
});

test('restore gives the setup back: files, folders, the home folder\'s files and the record, its order included', (t) => {
  const f = adopted(t);
  const before = treeOf(f.setup);
  const homeBefore = treeOf(f.home);
  const recordBefore = readFileSync(path.join(f.setup, 'adoption/installed.json'), 'utf8');
  const done = undoItems(f.setup, undefined, opts6(f, { pluginList: [] }));
  assert.notDeepEqual(treeOf(f.setup), before);
  assert.ok(!existsSync(path.join(f.home, '.claude/agents/skeptic.md')));
  // The preview moves nothing.
  const preview = restoreRemoved(f.setup, done.stamp, { home: f.home });
  assert.ok(preview.files.length > 0);
  assert.ok(!existsSync(path.join(f.setup, 'tools/one/a.md')));
  const back = restoreRemoved(f.setup, done.stamp, { home: f.home, yes: true });
  assert.deepEqual(back.commands, ['claude plugin install media@my-studio-os --scope user'], 'the record gives the plugin back; Claude Code does not have it');
  assert.deepEqual(treeOf(f.setup), before);
  assert.deepEqual(treeOf(f.home), homeBefore);
  assert.equal(readFileSync(path.join(f.setup, 'adoption/installed.json'), 'utf8'), recordBefore);
  assert.equal(readFileSync(path.join(removedDir(f), 'installed.json'), 'utf8'), recordBefore);
});

// The undo took a kit plugin out of the setup's snapshot (plugin-snapshot.mjs --remove), and maybe its marketplace,
// so a bare install fails: the restore names the card's plugin steps, which scan, write, install and check it.
test('a restore that gives a kit plugin back names its card\'s plugin steps, not a bare install', (t) => {
  const f = adopted(t);
  const done = undoItems(f.setup, undefined, opts6(f, { pluginList: [] }));
  const r = runAt(f, 'restore', f.setup, done.stamp);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^ {2}run plugin steps 1 to 4 of cards\/pack-media\.md, without step 4's record \(the restore put it back\): the undo took media out of the snapshot$/m);
  assert.equal(r.stdout.includes('run in the setup folder: claude plugin install media@my-studio-os'), false);
  // No command is printed for a kit plugin, so the summary of the restore itself points to the line above, not to a command.
  const done2 = runAt(f, 'restore', f.setup, done.stamp, '--yes');
  assert.equal(done2.status, 0, done2.stderr);
  assert.match(done2.stdout, /^ {2}run plugin steps 1 to 4 of cards\/pack-media\.md/m);
  assert.equal(/run the commands? above/.test(done2.stdout), false, done2.stdout);
  assert.match(done2.stdout, /installed again: follow the line above$/m);
});

// A record from before the rename names media@studio-os, the kit's own marketplace: a bare install of that would
// load from the kit folder unscanned once it is added, so the restore names the card's steps, record included.
test('a restore of a plugin recorded under the kit\'s own marketplace never prints its install', (t) => {
  const f = fixture(t);
  recordItem(f.setup, { ...PLUGIN, plugin: 'media@studio-os' }, f.opts);
  const done = undoItems(f.setup, undefined, opts6(f, { pluginList: [] }));
  const r = runAt(f, 'restore', f.setup, done.stamp);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^ {2}run plugin steps 1 to 4 of cards\/pack-media\.md, its record included: the record names media@studio-os, the kit's own marketplace, never installed from$/m);
  assert.equal(r.stdout.includes('claude plugin install media@studio-os'), false, r.stdout);
});

test('restore refuses when the place is taken, when a path is a link or runs through one, and when the record changed', (t) => {
  const f = adopted(t);
  undoItems(f.setup, ['one'], opts6(f));
  const stamped = () => readdirSync(removedDir(f), { recursive: true }).map(String).sort();
  const inStamp = stamped();
  f.w(f.setup, 'tools/one/a.md', 'made since');
  let r = runCli('restore', f.setup, STAMP, '--yes');
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /^ {2}taken: tools\/one\/a\.md/m);
  assert.match(r.stdout, /^nothing moved$/m);
  assert.deepEqual(stamped(), inStamp);
  assert.equal(readFileSync(path.join(f.setup, 'tools/one/a.md'), 'utf8'), 'made since');
  rmSync(path.join(f.setup, 'tools'), { recursive: true });
  // A link where a removed folder was: what goes back would land outside the setup.
  f.w(f.base, 'elsewhere/x.md', 'x');
  try {
    symlinkSync(path.join(f.base, 'elsewhere'), path.join(f.setup, 'tools'), 'junction');
  } catch (e) {
    t.skip(`a link cannot be made here: ${e.code}`);
    return;
  }
  r = runCli('restore', f.setup, STAMP, '--yes');
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /^ {2}a link: tools\/one\/a\.md/m);
  assert.deepEqual(stamped(), inStamp);
  assert.ok(!existsSync(path.join(f.base, 'elsewhere/one')), 'nothing went through the link');
  unlinkSync(path.join(f.setup, 'tools'));
  // A record written since the undo would be lost.
  recordItem(f.setup, { id: 'later', decision: 'SKIP' }, f.opts);
  r = runCli('restore', f.setup, STAMP, '--yes');
  assert.equal(r.status, 1);
  assert.match(r.stdout, /the record changed since the undo/);
  assert.deepEqual(stamped(), inStamp);
});

test('a set of items removes a file only its items wrote; a file an item outside the set also wrote is kept', (t) => {
  const f = adopted(t);
  const done = undoItems(f.setup, ['p1', 'p2', 'q'], opts6(f));
  const by = Object.fromEntries(done.items.map((x) => [x.id, x]));
  assert.deepEqual(by.p1.removed, ['both.md'], 'removed with the item that created it first');
  assert.deepEqual(by.p2.removed, []);
  assert.ok(!existsSync(path.join(f.setup, 'both.md')));
  assert.deepEqual(by.q.removed, []);
  assert.match(by.q.keep.map((k) => `${k.name} ${k.why}`).join('\n'), /^q\.md also written by r$/m);
  assert.ok(existsSync(path.join(f.setup, 'q.md')));
  assert.deepEqual(readRecord(f.setup).items.filter((x) => x.decision === 'UNDONE').map((x) => x.id).sort(), ['p1', 'p2']);
});

test('--all undoes in the reverse order of the record; two undos in one second get two folders', (t) => {
  const f = adopted(t);
  assert.deepEqual(undoPlans(f.setup, undefined, f.opts).map((p) => p.id), ['pack-media', 'guard', 'r', 'q', 'p2', 'p1', 'skeptic', 'one']);
  assert.deepEqual(undoPlans(f.setup, ['one', 'q'], f.opts).map((p) => p.id), ['q', 'one']);
  assert.throws(() => undoPlans(f.setup, ['nope'], f.opts), /no item nope/);
  const a = undoItems(f.setup, ['one'], opts6(f));
  const b = undoItems(f.setup, ['skeptic'], opts6(f));
  assert.deepEqual([a.stamp, b.stamp], [STAMP, `${STAMP}-2`]);
  assert.ok(existsSync(path.join(removedDir(f, `${STAMP}-2`), 'manifest.json')));
});

test('an undo that stops part way: the error names the stamp, a record written since is never lost, a file copied but not removed counts as in place', (t) => {
  const f = adopted(t);
  f.w(f.setup, 'two/x.md', 'x');
  recordItem(f.setup, { id: 'two', decision: 'ADOPT', created: ['two'] }, f.opts);
  // The move copies, then fails to remove the original: both are there.
  let calls = 0;
  const move = (from, to) => { calls += 1; mkdirSync(path.dirname(to), { recursive: true }); copyFileSync(from, to); if (calls === 2) throw new Error('EBUSY: the file is open'); unlinkSync(from); };
  let err;
  try { undoItems(f.setup, ['one', 'two'], opts6(f, { move })); } catch (e) { err = e; }
  assert.match(err?.message || '', /EBUSY/);
  assert.equal(err.stamp, STAMP);
  const after = readFileSync(path.join(f.setup, 'adoption/installed.json'), 'utf8');
  // A record written since: the restore must refuse rather than lose it.
  recordItem(f.setup, { id: 'three', decision: 'SKIP' }, f.opts);
  let r = restoreRemoved(f.setup, STAMP, { home: f.home, yes: true });
  assert.equal(r.done, false);
  assert.match(r.refused.map((x) => x.why).join('\n'), /the record changed since the undo/);
  assert.ok(readRecord(f.setup).items.some((x) => x.id === 'three'));
  // Without it, the restore goes through, and the file whose original stayed counts as in place.
  writeFileSync(path.join(f.setup, 'adoption/installed.json'), after);
  r = restoreRemoved(f.setup, STAMP, { home: f.home, yes: true });
  assert.equal(r.done, true, JSON.stringify(r.refused));
  for (const [p, text] of [['tools/one/a.md', 'a'], ['tools/one/sub/b.md', 'b']]) assert.equal(readFileSync(path.join(f.setup, p), 'utf8'), text);
});

test('several items: every file moves before any folder is looked at, so a folder another item emptied goes too', (t) => {
  const f = fixture(t);
  // b made the agents folder and wrote b.md; a then wrote a.md there; b was recorded again, so it is newest.
  f.w(f.setup, '.claude/agents/b.md', 'b');
  recordItem(f.setup, { id: 'b', decision: 'ADOPT', created: ['.claude/agents/b.md'], made: ['.claude/agents'] }, f.opts);
  f.w(f.setup, '.claude/agents/a.md', 'a');
  recordItem(f.setup, { id: 'a', decision: 'ADOPT', created: ['.claude/agents/a.md'] }, f.opts);
  recordItem(f.setup, { id: 'b', decision: 'ADOPT', created: ['.claude/agents/b.md'], made: ['.claude/agents'] }, f.opts);
  const done = undoItems(f.setup, undefined, opts6(f));
  assert.deepEqual(done.items.map((x) => [x.id, x.undone, x.keep.length]), [['b', true, 0], ['a', true, 0]]);
  assert.ok(!existsSync(path.join(f.setup, '.claude/agents')));
});

test('anything in adoption/ is kept, a folder holding adoption/ is refused, and an undo that changes nothing makes no folder', (t) => {
  const f = fixture(t);
  assert.throws(() => recordItem(f.setup, { id: 'all', decision: 'ADOPT', created: ['.'] }, f.opts), /holds adoption\//);
  // A record written by hand, or by an older tool, that names a file in adoption/.
  f.w(f.setup, 'adoption/plan.md', 'plan');
  const rec = readRecord(f.setup);
  rec.items.push({ id: 'odd', decision: 'ADOPT', date: '2026-11-26', kitVersion: null, kitHash: null, check: 'pending', files: [{ path: 'adoption/plan.md', how: 'created', sha256: sha('plan') }], folders: [], settings: [] });
  writeFileSync(path.join(f.setup, 'adoption/installed.json'), JSON.stringify(rec, null, 2));
  assert.deepEqual(undoPlan(f.setup, 'odd', f.opts).keep.map((k) => k.why), ['in adoption/, the adoption\'s own record']);
  // An item with only an edited file and a key: nothing to move, nothing recorded, no stamp folder.
  recordItem(f.setup, { id: 'guard', decision: 'ADOPT', edited: ['CLAUDE.md'], settings: ['.claude/settings.json#hooks'] }, f.opts);
  const done = undoItems(f.setup, ['guard'], opts6(f));
  assert.equal(done.stamp, null);
  assert.ok(!existsSync(path.join(f.setup, 'adoption/removed')));
  const r = runAt(f, 'undo', f.setup, 'guard', '--yes');
  assert.match(r.stdout, /^nothing moved or recorded$/m);
  assert.ok(!/to put it back/.test(r.stdout));
});

test('restore refuses a manifest entry whose copy is not where an undo puts it', (t) => {
  const f = adopted(t);
  undoItems(f.setup, ['one'], opts6(f));
  const file = path.join(removedDir(f), 'manifest.json');
  const m = JSON.parse(readFileSync(file, 'utf8'));
  m.files[0].at = '../../../q.md';
  writeFileSync(file, JSON.stringify(m));
  const r = restoreRemoved(f.setup, STAMP, { home: f.home, yes: true });
  assert.equal(r.done, false);
  assert.match(r.refused.map((x) => `${x.path} ${x.why}`).join('\n'), /^tools\/one\/a\.md its place in the stamp folder is not where an undo puts it$/m);
  assert.ok(existsSync(path.join(f.setup, 'q.md')), 'nothing outside the stamp folder was touched');
});

test('START-HERE says how to take it out again', () => {
  const text = readFileSync(path.join(KIT, 'START-HERE.md'), 'utf8');
  const part = text.split('## Taking it out again')[1]?.split(/\n## /)[0] || '';
  assert.ok(part, 'START-HERE has a section "Taking it out again"');
  for (const line of ['node tools/installed.mjs undo "$HOME/claude-setup" <item>', '--yes', 'node tools/installed.mjs restore "$HOME/claude-setup" <time> --yes', '--all',
    'claude plugin uninstall <domain>@my-studio-os --scope user --keep-data',
    'Claude Code keeps the old copy of a plugin for 14 days; installing it again takes the version your snapshot holds then.']) {
    assert.ok(part.includes(line), `the section holds: ${line}`);
  }
});
