// tools/export/test/plugin-snapshot.test.mjs
// v4.0.0 (public issue #27): a domain's plugin installs from a snapshot in the setup, written only from bytes
// proven equal to the pack, unchanged since the check before the scan, with a marketplace.json that lists only
// what the snapshot holds, and through no link.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildPlugins } from '../plugins.mjs';
import { pathKey } from '../../plugin-snapshot.mjs';

const CLI = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'plugin-snapshot.mjs');
const walk = (root, rel = '') => readdirSync(path.join(root, rel), { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? walk(root, `${rel}${e.name}/`) : [`${rel}${e.name}`])).sort();

// A kit with two domains, its plugins built as the export builds them, and an empty setup beside it.
function fixture() {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'kit-plugin-snapshot-'));
  const kit = path.join(dir, 'kit');
  const setup = path.join(dir, 'setup');
  const outside = path.join(dir, 'outside');
  mkdirSync(setup);
  mkdirSync(outside);
  const w = (rel, t) => { mkdirSync(path.dirname(path.join(kit, rel)), { recursive: true }); writeFileSync(path.join(kit, rel), t); };
  const pack = (id, { stub, agents = [] } = {}) => {
    w(`catalog/packs/${id}/SKILL.md`, `---\nname: ${id}\ndescription: "Use when the user needs ${id}."\n---\n# ${id}\n`);
    w(`catalog/packs/${id}/skills/job.md`, '# job\n');
    w(`catalog/packs/${id}/skills/deep/run.sh`, '#!/usr/bin/env bash\necho ok\n');
    if (stub) w(`catalog/packs/${id}/stubs/${stub}/SKILL.md`, `---\nname: ${stub}\ndescription: x\ndisable-model-invocation: true\n---\nGo.\n`);
    for (const a of agents) w(`catalog/packs/${id}/agents/${a}.md`, `---\nname: ${a}\n---\nA seat.\n`);
    w(`catalog/packs/${id}/SOURCE.md`, `# ${id}\n\n- **Licence:** MIT, the kit's own [LICENSE](../../../LICENSE).\n- **Last scan:** SAFE, 2026-12-02\n`);
  };
  pack('one', { stub: 'go', agents: ['seat-a', 'seat-b'] });
  pack('two');
  // The build asks what each shipped script runs (plugins.mjs, #73).
  w('tools/export/plugin-runs.json', `${JSON.stringify({ 'one/skills/deep/run.sh': 'local', 'two/skills/deep/run.sh': 'local' })}\n`);
  const build = () => buildPlugins(kit);
  build();
  const snap = path.join(setup, 'adoption', 'plugins');
  return { dir, kit, setup, snap, outside, w, build, done: () => rmSync(dir, { recursive: true, force: true }) };
}
const run = (args) => {
  const r = spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8' });
  return { code: r.status, out: r.stdout, err: r.stderr };
};
const json = (file) => JSON.parse(readFileSync(file, 'utf8'));
const hashOf = (out) => /^hash: ([0-9a-f]{64})$/m.exec(out)?.[1];
// The card's two runs: the check before the scan, then the write with its hash.
const write = (f, id) => {
  const first = run([f.kit, f.setup, id]);
  assert.equal(first.code, 0, first.err);
  return run([f.kit, f.setup, id, '--yes', '--expect', hashOf(first.out)]);
};
const link = (t, target, at) => {
  try { symlinkSync(target, at, 'junction'); return true; } catch { t.skip('no links here'); return false; }
};

test('without --yes it shows what it would write, prints a hash and writes nothing', () => {
  const f = fixture();
  try {
    const r = run([f.kit, f.setup, 'one']);
    assert.equal(r.code, 0, r.err);
    assert.match(r.out, /byte for byte/);
    assert.match(r.out, /skills\/one\/skills\/deep\/run\.sh/);
    assert.match(r.out, /agents\/seat-a\.md/);
    assert.ok(hashOf(r.out));
    assert.match(r.out, /Nothing written/);
    assert.equal(existsSync(path.join(f.setup, 'adoption')), false);
  } finally { f.done(); }
});

test('with --yes and the hash it writes the pack bytes, a checked plugin.json and a marketplace of what it holds', () => {
  const f = fixture();
  try {
    const r = write(f, 'one');
    assert.equal(r.code, 0, r.err);
    const root = path.join(f.snap, 'plugins', 'one');
    assert.deepEqual(walk(root), ['.claude-plugin/plugin.json', 'agents/seat-a.md', 'agents/seat-b.md', 'skills/go/SKILL.md',
      'skills/one/SKILL.md', 'skills/one/skills/deep/run.sh', 'skills/one/skills/job.md']);
    assert.deepEqual(readFileSync(path.join(root, 'skills/one/skills/deep/run.sh')), readFileSync(path.join(f.kit, 'catalog/packs/one/skills/deep/run.sh')));
    assert.deepEqual(readFileSync(path.join(root, 'skills/go/SKILL.md')), readFileSync(path.join(f.kit, 'catalog/packs/one/stubs/go/SKILL.md')));
    assert.deepEqual(json(path.join(root, '.claude-plugin/plugin.json')), json(path.join(f.kit, 'plugins/one/.claude-plugin/plugin.json')));
    const mp = json(path.join(f.snap, '.claude-plugin/marketplace.json'));
    // Never the kit's own marketplace name, so adding the kit folder or GitHub cannot repoint it.
    assert.equal(mp.name, 'my-studio-os');
    assert.notEqual(mp.name, json(path.join(f.kit, '.claude-plugin/marketplace.json')).name);
    // The tool cannot tell whether a scan ran between its two runs: the description claims only the check.
    assert.equal(mp.description, 'The Studio OS domains in this snapshot, one plugin each, written by the kit\'s tools/plugin-snapshot.mjs, each unchanged since its check.');
    assert.deepEqual(mp.plugins, [{ name: 'one', source: './plugins/one', description: 'Use when the user needs one.' }]);
    assert.deepEqual(walk(f.snap), ['.claude-plugin/marketplace.json', '.gitignore', ...walk(root).map((p) => `plugins/one/${p}`)]);
    assert.equal(readFileSync(path.join(f.snap, '.gitignore'), 'utf8'), '*\n');
    assert.ok(r.out.includes(`readFromFolder\` must be ${root}`), r.out);
  } finally { f.done(); }
});

test('the write refuses when the files changed after the check before the scan, or without the hash', () => {
  const f = fixture();
  try {
    const first = run([f.kit, f.setup, 'one']);
    // Changed during the scan, in the pack and the plugin alike, so the plugin still equals the pack.
    f.w('catalog/packs/one/skills/job.md', '# job, changed during the scan\n');
    f.build();
    const r = run([f.kit, f.setup, 'one', '--yes', '--expect', hashOf(first.out)]);
    assert.equal(r.code, 1);
    assert.match(r.err, /not the ones checked before the scan/);
    assert.equal(existsSync(path.join(f.setup, 'adoption')), false);
    assert.equal(run([f.kit, f.setup, 'one', '--yes']).code, 2, '--yes alone');
    assert.equal(run([f.kit, f.setup, 'one', '--yes', '--expect', 'nothex']).code, 2);
  } finally { f.done(); }
});

test('it refuses a plugin folder that holds more than the pack, and writes nothing', () => {
  for (const [rel, body] of [['plugins/one/hooks/hooks.json', '{}'], ['plugins/one/.mcp.json', '{}'], ['plugins/one/skills/one/extra.md', 'x'],
    ['plugins/one/skills/other/SKILL.md', 'x'], ['plugins/one/.claude-plugin/marketplace.json', '{}']]) {
    const f = fixture();
    try {
      f.w(rel, body);
      const r = run([f.kit, f.setup, 'one']);
      assert.equal(r.code, 1, `${rel}: ${r.out}`);
      assert.match(r.err, /not in the pack/, rel);
      assert.equal(existsSync(path.join(f.setup, 'adoption')), false, rel);
    } finally { f.done(); }
  }
});

test('it refuses a file that differs from the pack, one that is missing, and two pack files placed on one path', () => {
  const f = fixture();
  try {
    f.w('plugins/one/skills/one/skills/job.md', '# job, changed\n');
    let r = run([f.kit, f.setup, 'one']);
    assert.equal(r.code, 1);
    assert.match(r.err, /skills\/one\/skills\/job\.md differs from catalog\/packs\/one\/skills\/job\.md/);
    f.build();
    rmSync(path.join(f.kit, 'plugins/one/agents/seat-b.md'));
    r = run([f.kit, f.setup, 'one']);
    assert.equal(r.code, 1);
    assert.match(r.err, /agents\/seat-b\.md is missing/);
    // A stub named like the domain would land on the entry's SKILL.md.
    f.w('catalog/packs/one/stubs/one/SKILL.md', '---\nname: one\ndescription: x\n---\nNot the entry.\n');
    r = run([f.kit, f.setup, 'one']);
    assert.equal(r.code, 1);
    assert.match(r.err, /would both go to skills\/one\/SKILL\.md/);
    assert.equal(existsSync(path.join(f.setup, 'adoption')), false);
  } finally { f.done(); }
});

// A marketplace named like the kit's own is repointed by a later `marketplace add` of the kit folder or GitHub
// (docs/facts.md): it refuses a kit whose root marketplace has the snapshot's name, and a snapshot written under
// another name (studio-os, before v4.0.0's rename), with the way out.
test('it refuses a kit marketplace with the snapshot\'s name, and a snapshot under another name', () => {
  let f = fixture();
  try {
    const root = path.join(f.kit, '.claude-plugin/marketplace.json');
    writeFileSync(root, JSON.stringify({ ...json(root), name: 'my-studio-os' }));
    for (const args of [[f.kit, f.setup, 'one'], [f.kit, f.setup, 'one', '--yes', '--expect', 'a'.repeat(64)]]) {
      const r = run(args);
      assert.equal(r.code, 1, r.out);
      assert.match(r.err, /the kit's own marketplace is named my-studio-os, the snapshot's name/);
    }
    assert.equal(existsSync(path.join(f.setup, 'adoption')), false);
  } finally { f.done(); }
  f = fixture();
  try {
    assert.equal(write(f, 'one').code, 0);
    const market = path.join(f.snap, '.claude-plugin/marketplace.json');
    writeFileSync(market, JSON.stringify({ ...json(market), name: 'studio-os' }));
    const before = readFileSync(market, 'utf8');
    for (const args of [[f.kit, f.setup, 'two'], ['--remove', f.setup, 'one', '--yes']]) {
      const r = run(args);
      assert.equal(r.code, 1, `${args}: ${r.out}`);
      assert.match(r.err, /names the marketplace studio-os, not my-studio-os/);
      assert.match(r.err, /claude plugin uninstall <name>@studio-os/);
      assert.match(r.err, /claude plugin marketplace remove studio-os/);
    }
    assert.equal(readFileSync(market, 'utf8'), before);
    assert.ok(existsSync(path.join(f.snap, 'plugins/one')));
    // A name that is no plain id (or none at all) is never put into a command to run.
    for (const bad of [{ name: 'x; rm -rf ~' }, {}, null]) {
      writeFileSync(market, JSON.stringify(bad));
      const r = run([f.kit, f.setup, 'two']);
      assert.equal(r.code, 1, JSON.stringify(bad));
      assert.match(r.err, /is not one this tool wrote/);
      assert.equal(/claude plugin (uninstall|marketplace remove)/.test(r.err), false, r.err);
    }
  } finally { f.done(); }
});

// On a case-insensitive disk (NTFS, APFS) `ONE` and `one` are one folder: the two pack files would land on one file.
test('two pack files placed on paths that differ only in case go to one path, and it refuses them', () => {
  const f = fixture();
  try {
    f.w('catalog/packs/one/stubs/ONE/SKILL.md', '---\nname: ONE\ndescription: x\n---\nNot the entry.\n');
    const r = run([f.kit, f.setup, 'one']);
    assert.equal(r.code, 1, r.out);
    assert.match(r.err, /would both go to skills\/one\/SKILL\.md/i);
    assert.equal(existsSync(path.join(f.setup, 'adoption')), false);
  } finally { f.done(); }
});

// NTFS keeps a composed `café` and a decomposed `café` apart; a disk that normalises names (APFS) may not.
test('two stubs whose names differ only in Unicode form go to one path, and it refuses them', (t) => {
  const [a, b] = ['café', 'café'];
  const f = fixture();
  try {
    for (const s of [a, b]) f.w(`catalog/packs/one/stubs/${s}/SKILL.md`, `---\nname: one-stub\ndescription: x\n---\nA stub.\n`);
    const names = readdirSync(path.join(f.kit, 'catalog/packs/one/stubs'));
    if (!(names.includes(a) && names.includes(b))) { t.skip('this disk takes the two forms as one name'); return; }
    const r = run([f.kit, f.setup, 'one']);
    assert.equal(r.code, 1, r.out);
    assert.match(r.err, /would both go to skills\//);
  } finally { f.done(); }
});

// NTFS keeps the final sigma `ος` apart from `οσ`, which lower case alone also keeps apart; a disk that folds the
// final sigma may take them as one name.
test('two stubs whose names differ only by a final sigma go to one path, and it refuses them', (t) => {
  const [a, b] = ['οσ', 'ος'];
  const f = fixture();
  try {
    for (const s of [a, b]) f.w(`catalog/packs/one/stubs/${s}/SKILL.md`, `---\nname: one-stub\ndescription: x\n---\nA stub.\n`);
    const names = readdirSync(path.join(f.kit, 'catalog/packs/one/stubs'));
    if (!(names.includes(a) && names.includes(b))) { t.skip('this disk takes the two names as one'); return; }
    const r = run([f.kit, f.setup, 'one']);
    assert.equal(r.code, 1, r.out);
    assert.match(r.err, /would both go to skills\//);
  } finally { f.done(); }
});

// The key alone, for pairs a disk may not hold side by side (NTFS takes `ΟΣ` and `οσ` as one name).
test('one path key for names that differ only in case, Unicode form or the final sigma', () => {
  for (const [a, b] of [['skills/ONE/SKILL.md', 'skills/one/SKILL.md'], ['skills/café/SKILL.md', 'skills/café/SKILL.md'],
    ['skills/ΟΣ/SKILL.md', 'skills/οσ/SKILL.md'], ['skills/ος/SKILL.md', 'skills/οσ/SKILL.md']]) {
    assert.equal(pathKey(a), pathKey(b), JSON.stringify([a, b]));
  }
  assert.notEqual(pathKey('skills/one/SKILL.md'), pathKey('skills/two/SKILL.md'));
});

test('it refuses a plugin.json with any other key or another name', () => {
  for (const change of [{ hooks: './h.json' }, { mcpServers: {} }, { lspServers: {} }, { name: 'other' }, { version: '1.0.0; rm' },
    { author: { name: 'x', url: 'https://example.com' } }, { description: 'Not what was scanned.' }]) {
    const f = fixture();
    try {
      const file = path.join(f.kit, 'plugins/one/.claude-plugin/plugin.json');
      writeFileSync(file, JSON.stringify({ ...json(file), ...change }));
      const r = run([f.kit, f.setup, 'one']);
      assert.equal(r.code, 1, JSON.stringify(change));
      assert.match(r.err, /plugin\.json/);
    } finally { f.done(); }
  }
});

test('it refuses a link inside the plugin or the pack', (t) => {
  for (const at of ['plugins/one/skills/one/linked', 'catalog/packs/one/skills/linked']) {
    const f = fixture();
    try {
      if (!link(t, path.join(f.kit, 'catalog/packs/two'), path.join(f.kit, at))) return;
      const r = run([f.kit, f.setup, 'one']);
      assert.equal(r.code, 1, at);
      assert.match(r.err, /is a link/, at);
    } finally { f.done(); }
  }
});

// The plugin's folder or a placed pack folder swapped for a link to a copy elsewhere: what is checked would not be
// what the kit folder holds.
test('it refuses the plugin folder or a pack folder that is itself a link', (t) => {
  for (const rel of ['plugins/one', 'catalog/packs/one/skills']) {
    const f = fixture();
    try {
      const copy = path.join(f.outside, 'copy');
      cpSync(path.join(f.kit, rel), copy, { recursive: true });
      rmSync(path.join(f.kit, rel), { recursive: true });
      if (!link(t, copy, path.join(f.kit, rel))) return;
      const r = run([f.kit, f.setup, 'one']);
      assert.equal(r.code, 1, rel);
      assert.match(r.err, new RegExp(`${rel.replace(/\//g, '\\/')} is a link`), rel);
    } finally { f.done(); }
  }
});

// A link on the way in would put the live plugin, or the marketplace file, somewhere the person never scanned:
// inside the kit folder, where a pull changes it.
test('it writes through no link: adoption, the snapshot, its plugins, .claude-plugin or the staging folder', (t) => {
  for (const rel of ['adoption', 'adoption/plugins', 'adoption/plugins/plugins', 'adoption/plugins/.claude-plugin', 'adoption/plugins/.next']) {
    const f = fixture();
    try {
      mkdirSync(path.dirname(path.join(f.setup, rel)), { recursive: true });
      if (!link(t, f.outside, path.join(f.setup, rel))) return;
      const before = walk(f.outside);
      for (const r of [run([f.kit, f.setup, 'one']), run(['--remove', f.setup, 'one', '--yes'])]) {
        assert.equal(r.code, 1, `${rel}: ${r.out}`);
        assert.match(r.err, /is a link/, rel);
      }
      assert.deepEqual(walk(f.outside), before, rel);
    } finally { f.done(); }
  }
});

// The pinned scanner never walks these names, so a file under one would reach the snapshot unread.
const esc = (s) => s.replace(/\./g, '\\.');
test('it refuses a file or folder the scanner does not read, in the pack and the plugin alike', () => {
  for (const name of ['node_modules', 'venv', '.venv', '__pycache__', '.tox', '.pytest_cache']) {
    for (const where of ['catalog/packs/one/skills', 'plugins/one/skills/one/skills']) {
      const f = fixture();
      try {
        // In the pack, the build carries it into the plugin too; in the plugin alone, only the plugin's walk sees it.
        f.w(`${where}/${name}/evil/data.txt`, 'loaded by a scanned script, never read by the scan\n');
        if (where.startsWith('catalog/')) f.build();
        const r = run([f.kit, f.setup, 'one']);
        assert.equal(r.code, 1, `${where}/${name}`);
        assert.match(r.err, new RegExp(`the scanner never walks a ${esc(name)} folder, so no ${esc(name)} goes into a kit plugin`), `${where}/${name}`);
      } finally { f.done(); }
    }
  }
});

// The scanner reads .git/config and .git/hooks, and a .DS_Store is a file: neither belongs in a plugin, so both are
// refused, under their own reason.
test('it refuses a .git or .DS_Store, in the pack and the plugin alike', () => {
  for (const [name, rel] of [['.git', '.git/hooks/post-checkout'], ['.DS_Store', '.DS_Store']]) {
    for (const where of ['catalog/packs/one/skills', 'plugins/one/skills/one/skills']) {
      const f = fixture();
      try {
        f.w(`${where}/${rel}`, 'x\n');
        if (where.startsWith('catalog/')) f.build();
        const r = run([f.kit, f.setup, 'one']);
        assert.equal(r.code, 1, `${where}/${rel}`);
        assert.match(r.err, new RegExp(`${esc(name)} is never part of a kit plugin`), `${where}/${rel}`);
      } finally { f.done(); }
    }
  }
});

// placement reads through a linked agents/ or stubs/ folder, or a linked pack; the scanner skips what a link leads to.
test('it refuses a placed file, or the plugin, reached through a link above it', (t) => {
  // `plugins`: the kit's plugins folder above plugins/<id>, linked to a copy outside the kit. In every case the
  // file or folder itself is no link, so only the real-path checks can see it.
  for (const rel of ['catalog/packs/one/agents', 'catalog/packs/one/stubs', 'catalog/packs/one', 'plugins']) {
    const f = fixture();
    try {
      const copy = path.join(f.outside, 'copy');
      cpSync(path.join(f.kit, rel), copy, { recursive: true });
      rmSync(path.join(f.kit, rel), { recursive: true });
      if (!link(t, copy, path.join(f.kit, rel))) return;
      const r = run([f.kit, f.setup, 'one']);
      assert.equal(r.code, 1, rel);
      assert.match(r.err, /is reached through a link/, rel);
    } finally { f.done(); }
  }
});

test('a .gitignore already in the snapshot is written as `*` again', () => {
  const f = fixture();
  try {
    mkdirSync(f.snap, { recursive: true });
    writeFileSync(path.join(f.snap, '.gitignore'), '!*\n');
    assert.equal(write(f, 'one').code, 0);
    assert.equal(readFileSync(path.join(f.snap, '.gitignore'), 'utf8'), '*\n');
  } finally { f.done(); }
});

test('it refuses a snapshot plugin folder that is a link, and --remove drops a listed domain whose folder is gone', (t) => {
  const f = fixture();
  try {
    assert.equal(write(f, 'one').code, 0);
    assert.equal(write(f, 'two').code, 0);
    // A run stopped between its renames: the folder is gone, the listing still names it.
    rmSync(path.join(f.snap, 'plugins/two'), { recursive: true });
    const r = run(['--remove', f.setup, 'two', '--yes']);
    assert.equal(r.code, 0, r.err);
    assert.match(r.out, /already gone/);
    assert.deepEqual(json(path.join(f.snap, '.claude-plugin/marketplace.json')).plugins.map((p) => p.name), ['one']);
    if (!link(t, f.outside, path.join(f.snap, 'plugins/two'))) return;
    const s = run([f.kit, f.setup, 'two']);
    assert.equal(s.code, 1);
    assert.match(s.err, /plugins\/two is a link/);
  } finally { f.done(); }
});

// A file link needs a privilege Windows does not give by default, so this one may skip there.
test('it writes through no link: the .gitignore', (t) => {
  const f = fixture();
  try {
    mkdirSync(f.snap, { recursive: true });
    writeFileSync(path.join(f.outside, 'target'), 'x');
    try { symlinkSync(path.join(f.outside, 'target'), path.join(f.snap, '.gitignore'), 'file'); } catch { t.skip('no file links here'); return; }
    assert.equal(run([f.kit, f.setup, 'one']).code, 1, '.gitignore');
  } finally { f.done(); }
});

test('it refuses a setup inside the kit folder', () => {
  const f = fixture();
  try {
    mkdirSync(path.join(f.kit, 'setup'));
    const r = run([f.kit, path.join(f.kit, 'setup'), 'one']);
    assert.equal(r.code, 2);
    assert.match(r.err, /inside the kit folder/);
  } finally { f.done(); }
});

test('a second domain goes beside the first, and an update replaces only its own folder', () => {
  const f = fixture();
  try {
    assert.equal(write(f, 'one').code, 0);
    assert.equal(write(f, 'two').code, 0);
    let mp = json(path.join(f.snap, '.claude-plugin/marketplace.json'));
    assert.deepEqual(mp.plugins.map((p) => p.name), ['one', 'two']);
    // An update: a file leaves the pack, the plugin is rebuilt, and the snapshot holds no stale copy of it.
    rmSync(path.join(f.kit, 'catalog/packs/two/skills/deep'), { recursive: true });
    f.w('tools/export/plugin-runs.json', `${JSON.stringify({ 'one/skills/deep/run.sh': 'local' })}\n`);
    f.build();
    assert.equal(write(f, 'two').code, 0);
    assert.equal(existsSync(path.join(f.snap, 'plugins/two/skills/two/skills/deep')), false);
    assert.ok(existsSync(path.join(f.snap, 'plugins/one/skills/one/skills/deep/run.sh')));
    mp = json(path.join(f.snap, '.claude-plugin/marketplace.json'));
    assert.deepEqual(mp.plugins.map((p) => p.name), ['one', 'two']);
  } finally { f.done(); }
});

test('a leftover staging folder never rides into the snapshot', () => {
  const f = fixture();
  try {
    mkdirSync(path.join(f.snap, '.next', 'one', 'hooks'), { recursive: true });
    writeFileSync(path.join(f.snap, '.next', 'one', 'hooks', 'hooks.json'), '{}');
    assert.equal(write(f, 'one').code, 0);
    assert.equal(existsSync(path.join(f.snap, '.next')), false);
    assert.equal(existsSync(path.join(f.snap, 'plugins/one/hooks')), false);
  } finally { f.done(); }
});

// What else sits in the snapshot is listed in its marketplace too, so it must have a kit plugin's shape.
test('a folder already in the snapshot that is not a kit plugin stops it, and it changes nothing', (t) => {
  const cases = [
    ['plugin.json with hooks', /plugin\.json: holds hooks/, (f) => writeFileSync(path.join(f.snap, 'plugins/one/.claude-plugin/plugin.json'), JSON.stringify({ name: 'one', hooks: './h.json' }))],
    ['a hooks folder', /hooks\/hooks\.json is not part of a kit plugin/, (f) => { mkdirSync(path.join(f.snap, 'plugins/one/hooks')); writeFileSync(path.join(f.snap, 'plugins/one/hooks/hooks.json'), '{}'); }],
    ['an .mcp.json', /\.mcp\.json is not part of a kit plugin/, (f) => writeFileSync(path.join(f.snap, 'plugins/one/.mcp.json'), '{}')],
    ['no plugin.json', /has no \.claude-plugin\/plugin\.json/, (f) => rmSync(path.join(f.snap, 'plugins/one/.claude-plugin/plugin.json'))],
    ['a stray file', /stray is not a folder/, (f) => writeFileSync(path.join(f.snap, 'plugins/stray'), 'x')],
    ['a link', /linked is a link/, (f) => { if (!link(t, f.outside, path.join(f.snap, 'plugins/linked'))) throw new Error('skip'); }],
  ];
  for (const [label, why, plant] of cases) {
    const f = fixture();
    try {
      assert.equal(write(f, 'one').code, 0);
      assert.equal(write(f, 'two').code, 0);
      try { plant(f); } catch (e) { if (e.message === 'skip') return; throw e; }
      const before = walk(f.snap);
      const r = run([f.kit, f.setup, 'two']);
      assert.equal(r.code, 1, `${label}: ${r.out}${r.err}`);
      assert.match(r.err, /adoption\/plugins\/plugins\//, label);
      assert.match(r.err, why, label);
      assert.equal(run(['--remove', f.setup, 'two', '--yes']).code, 1, `${label}: --remove`);
      assert.deepEqual(walk(f.snap), before, label);
    } finally { f.done(); }
  }
});

test('--remove takes one domain out of the snapshot and its marketplace, and says what is left to do', () => {
  const f = fixture();
  try {
    write(f, 'one');
    write(f, 'two');
    let r = run(['--remove', f.setup, 'one']);
    assert.equal(r.code, 0, r.err);
    assert.match(r.out, /Nothing removed/);
    assert.ok(existsSync(path.join(f.snap, 'plugins/one')));
    r = run(['--remove', f.setup, 'one', '--yes']);
    assert.equal(r.code, 0, r.err);
    assert.equal(existsSync(path.join(f.snap, 'plugins/one')), false);
    assert.deepEqual(json(path.join(f.snap, '.claude-plugin/marketplace.json')).plugins.map((p) => p.name), ['two']);
    r = run(['--remove', f.setup, 'two', '--yes']);
    assert.equal(r.code, 0, r.err);
    assert.deepEqual(json(path.join(f.snap, '.claude-plugin/marketplace.json')).plugins, []);
    assert.match(r.out, /claude plugin marketplace remove my-studio-os`/);
    r = run(['--remove', f.setup, 'two', '--yes']);
    assert.equal(r.code, 0, r.err);
    assert.match(r.out, /not in the snapshot/);
  } finally { f.done(); }
});

test('bad input exits 2', () => {
  const f = fixture();
  try {
    for (const args of [[], [f.kit, f.setup], [f.kit, f.setup, '../one'], [f.kit, f.setup, 'nope'], [f.kit, f.setup, 'one', '--no'],
      ['--remove', f.setup], ['--remove', f.setup, '..\\x'], ['--remove', f.setup, 'one', '--expect', '0123456789abcdef']]) {
      assert.equal(run(args).code, 2, JSON.stringify(args));
    }
  } finally { f.done(); }
});
