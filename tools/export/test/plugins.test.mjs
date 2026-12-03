import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { splitFrontmatter } from '../frontmatter.mjs';
const KIT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const read = (r) => readFileSync(path.join(KIT, r), 'utf8').replace(/\r\n/g, '\n');
const flat = (s) => s.replace(/\s+/g, ' ');
const D = '.claude/skills/drill-to-adopt';
const description = () => flat(splitFrontmatter(read(`${D}/SKILL.md`)).raw).toLowerCase();
const tokens = (files) => Math.ceil(files.reduce((n, f) => n + readFileSync(path.join(KIT, f)).length, 0) / 4);
// Every sentence stands in the text, word for word once line breaks are spaces: a rule that is weakened or dropped goes red.
const has = (text, sentences) => { for (const s of sentences) assert.ok(text.includes(s), `missing: ${s}`); };
// The sentences stand in this order.
const inOrder = (text, marks) => { let last = -1; for (const s of marks) { const at = text.indexOf(s); assert.ok(at > last, `missing or out of order: ${s}`); last = at; } };

// tools/export/test/plugins.test.mjs
// v4.0.0 (public issue #27): each domain as a Claude Code plugin, byte copies of the pack placed as vet-and-adopt
// places a domain, with a generated plugin.json and README, in a marketplace named studio-os at the kit's root.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import { placement, packSource } from '../placement.mjs';
import { gateRisky, gateMarkers } from '../gates.mjs';
import { groupOf } from '../release-files.mjs';
import { buildPlugins, pluginVersion, NETWORK, STARTS, packScripts } from '../plugins.mjs';
import { runExport } from '../export.mjs';
import { scanItemHashes } from '../scan.mjs';
import { CHANGELOG_HEAD } from '../changelog.mjs';
import { makePackHub, FIXTURE_OWNER, cardText } from './fixture-hub.mjs';

const TRIAGE_URL = 'https://github.com/Richicinschi/studio-os/blob/main/tools/export/scan-triage.md';
const walk = (root, rel = '') => readdirSync(path.join(root, rel), { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? walk(root, `${rel}${e.name}/`) : [`${rel}${e.name}`])).sort();
const bytes = (root, r) => readFileSync(path.join(root, r));

// A stage as the build leaves it: two domains (one with a stub, agents and a script), a core skill, an agent, cards.
function makeStage() {
  const stage = mkdtempSync(path.join(os.tmpdir(), 'kit-plugins-'));
  const w = (rel, t) => { mkdirSync(path.dirname(path.join(stage, rel)), { recursive: true }); writeFileSync(path.join(stage, rel), t); };
  const pack = (id, { stub, agents = [], script } = {}) => {
    const desc = `Use when the user needs ${id} and wants its jobs done, with enough words to pass the length rule.`;
    w(`catalog/packs/${id}/SKILL.md`, `---\nname: ${id}\ndescription: "${desc}"\n---\n# ${id}\n\nIndex.\n`);
    w(`catalog/packs/${id}/skills/job.md`, '# job\n\nSee [the index](../SKILL.md).\n');
    w(`catalog/packs/${id}/skills/deep/notes.md`, 'A nested file.\n');
    if (script) w(`catalog/packs/${id}/skills/deep/run.sh`, '#!/usr/bin/env bash\necho ok\n');
    if (stub) w(`catalog/packs/${id}/stubs/${stub}/SKILL.md`, `---\nname: ${stub}\ndescription: x\n---\nRead \`${id}/skills/job.md\`.\n`);
    for (const a of agents) w(`catalog/packs/${id}/agents/${a}.md`, `---\nname: ${a}\ndescription: A seat.\n---\nA seat.\n`);
    const credits = stub ? '; see [the credits](skills/deep/notes.md)' : '';
    w(`catalog/packs/${id}/SOURCE.md`, `# ${id}: source\n\n- **Origin:** Written in the studio's own words.\n- **Licence:** MIT, the kit's own [LICENSE](../../../LICENSE)${credits}.\n- **Last scan:** CAUTION (risk 25/100), SkillSpector v2.13.6 with --no-llm, 2026-11-26; 1 finding, read: 1 false positive ([triage](../../../tools/export/scan-triage.md#pack${id}-caution-25100-1-finding))\n`);
    w(`cards/pack-${id}.md`, `# pack-${id}\n`);
    return desc;
  };
  const descs = { 'one-domain': pack('one-domain', { stub: 'one-stub', agents: ['seat-a', 'seat-b'], script: true }), 'two-domain': pack('two-domain') };
  w('tools/export/plugin-runs.json', `${JSON.stringify({ 'one-domain/skills/deep/run.sh': 'local' })}\n`);
  w('catalog/skills/alpha/SKILL.md', '---\nname: alpha\ndescription: x\n---\n# alpha\n');
  w('catalog/agents/gamma.md', '---\nname: gamma\n---\nA seat.\n');
  return { stage, w, descs, done: () => rmSync(stage, { recursive: true, force: true }) };
}

test('every domain is a plugin, and nothing else is', () => {
  const s = makeStage();
  try {
    const out = buildPlugins(s.stage, { last: {} });
    assert.deepEqual(out.plugins.map((p) => p.id), ['one-domain', 'two-domain']);
    assert.deepEqual(readdirSync(path.join(s.stage, 'plugins')).sort(), ['one-domain', 'two-domain']);
    const all = walk(s.stage, 'plugins/');
    assert.equal(all.some((r) => /\/(alpha|gamma)(\/|\.md$)/.test(r)), false, all.join('\n'));
  } finally { s.done(); }
});

test('a plugin\'s files are the pack\'s files, byte for byte, where vet-and-adopt puts them', () => {
  const s = makeStage();
  try {
    buildPlugins(s.stage, { last: {} });
    for (const id of ['one-domain', 'two-domain']) {
      const root = `plugins/${id}`;
      const placed = new Set();
      for (const [from, to] of placement('pack', id, s.stage)) {
        const files = statSync(path.join(s.stage, from)).isDirectory()
          ? walk(s.stage, `${from}/`).map((f) => [f, `${to}/${f.slice(from.length + 1)}`]) : [[from, to]];
        for (const [a, b] of files) {
          assert.ok(bytes(s.stage, a).equals(bytes(s.stage, `${root}/${b}`)), `${a} -> ${root}/${b}`);
          placed.add(`${root}/${b}`);
        }
      }
      const extra = walk(s.stage, `${root}/`).filter((r) => !placed.has(r));
      assert.deepEqual(extra, [`${root}/.claude-plugin/plugin.json`, `${root}/README.md`].sort());
    }
    assert.deepEqual(placement('pack', 'one-domain', s.stage), [
      ['catalog/packs/one-domain/SKILL.md', 'skills/one-domain/SKILL.md'],
      ['catalog/packs/one-domain/skills', 'skills/one-domain/skills'],
      ['catalog/packs/one-domain/stubs/one-stub/SKILL.md', 'skills/one-stub/SKILL.md'],
      ['catalog/packs/one-domain/agents/seat-a.md', 'agents/seat-a.md'],
      ['catalog/packs/one-domain/agents/seat-b.md', 'agents/seat-b.md'],
    ]);
    assert.deepEqual(placement('skill', 'alpha', s.stage), [['catalog/skills/alpha', 'skills/alpha']]);
    assert.deepEqual(placement('agent', 'gamma', s.stage), [['catalog/agents/gamma.md', 'agents/gamma.md']]);
  } finally { s.done(); }
});

test('a plugin file knows its catalog file, so the gates\' allow entries cover the copy, and the markers gate reads it', () => {
  const s = makeStage();
  try {
    const out = buildPlugins(s.stage, { last: {} });
    for (const p of out.plugins) {
      for (const f of p.files.filter((r) => !/\/(README\.md|\.claude-plugin\/plugin\.json)$/.test(r))) {
        const src = packSource(f);
        assert.ok(src && bytes(s.stage, src).equals(bytes(s.stage, f)), `${f} -> ${src}`);
      }
      assert.equal(packSource(`plugins/${p.id}/README.md`), null);
    }
    // A floating image tag, assembled at runtime so this file passes the risky gate itself.
    s.w('catalog/packs/one-domain/skills/job.md', `# job\n\nUse \`FROM python${':'}latest\` as the bad example.\n`);
    buildPlugins(s.stage, { last: {} });
    const allow = [{ file: 'catalog/packs/one-domain/skills/job.md', phrase: 'as the bad example', why: 'a test' }];
    assert.equal(gateRisky(s.stage).filter((f) => f.startsWith('plugins/')).length, 1);
    assert.deepEqual(gateRisky(s.stage, allow), []);
    s.w('catalog/packs/two-domain/skills/job.md', '# job\n\nAsk the hub.\n');
    buildPlugins(s.stage, { last: {} });
    assert.deepEqual(gateMarkers(s.stage).map((f) => f.split(':')[0]).sort(),
      ['catalog/packs/two-domain/skills/job.md', 'plugins/two-domain/skills/two-domain/skills/job.md']);
  } finally { s.done(); }
});

test('the README carries the scan', () => {
  const s = makeStage();
  try {
    buildPlugins(s.stage, { last: {} });
    for (const id of ['one-domain', 'two-domain']) {
      const readme = readFileSync(path.join(s.stage, `plugins/${id}/README.md`), 'utf8');
      const line = readFileSync(path.join(s.stage, `catalog/packs/${id}/SOURCE.md`), 'utf8').split('\n').find((l) => l.startsWith('- **Last scan:**'));
      assert.ok(readme.includes(s.descs[id]), 'the description');
      assert.ok(readme.includes(line.replaceAll('](../../../', '](https://github.com/Richicinschi/studio-os/blob/main/')), 'the whole Last scan line, its link made absolute');
      assert.ok(readme.includes(TRIAGE_URL));
      assert.equal(readme.includes('](../'), false, 'no relative link: an installed plugin has no kit beside it');
      assert.ok(readme.split(/\s+/).filter(Boolean).length >= 40);
      // A plugin from a local folder loads in place: the README sends the person to the card's snapshot route.
      assert.ok(readme.includes(`Install it as the domain card in the kit, \`cards/pack-${id}.md\`, says.`));
      assert.ok(readme.includes('never from GitHub or from the kit folder itself'));
      assert.ok(readme.includes('`tools/plugin-snapshot.mjs` write this plugin into a snapshot in your setup after your scan, only if its files are unchanged since a check made before the scan'));
      assert.equal(readme.includes('claude plugin marketplace add'), false, 'no marketplace line that skips the snapshot');
      // The snapshot's marketplace, never the kit's own name.
      assert.ok(readme.includes('adds the marketplace `my-studio-os` from that snapshot'), readme);
    }
  } finally { s.done(); }
});

test('plugin.json and the marketplace', () => {
  const s = makeStage();
  try {
    const out = buildPlugins(s.stage, { last: {} });
    for (const id of ['one-domain', 'two-domain']) {
      const pj = JSON.parse(readFileSync(path.join(s.stage, `plugins/${id}/.claude-plugin/plugin.json`), 'utf8'));
      assert.deepEqual(Object.keys(pj).sort(), ['author', 'description', 'license', 'name', 'version']);
      assert.equal(pj.name, id);
      assert.equal(pj.description, s.descs[id]);
      assert.equal(pj.license, 'MIT');
      assert.deepEqual(pj.author, { name: 'Studio OS' });
      assert.equal(pj.version, '0.0.0');
    }
    const mp = JSON.parse(readFileSync(path.join(s.stage, '.claude-plugin/marketplace.json'), 'utf8'));
    assert.deepEqual(mp, out.marketplace);
    assert.equal(mp.name, 'studio-os');
    assert.deepEqual(mp.owner, { name: 'Studio OS' });
    // A marketplace added from the kit folder would load whatever a later pull brings, so it says never to add it from there.
    assert.ok(mp.description.includes('Never add it from this folder: a domain card installs its plugin from a snapshot that tools/plugin-snapshot.mjs writes after your scan.'), mp.description);
    assert.deepEqual(mp.plugins.map((p) => [p.name, p.source]), [['one-domain', './plugins/one-domain'], ['two-domain', './plugins/two-domain']]);
    assert.equal(mp.plugins.some((p) => 'version' in p), false);
  } finally { s.done(); }
});

test('an unchanged plugin keeps its version, a changed plugin takes the release, and a card-only change keeps the version', () => {
  const s = makeStage();
  try {
    const first = buildPlugins(s.stage, { release: '4.0.0', last: {} });
    assert.deepEqual(first.plugins.map((p) => p.version), ['4.0.0', '4.0.0']);
    const last = Object.fromEntries(first.plugins.map((p) => [p.id, { version: p.version, hash: p.hash }]));
    s.w('catalog/packs/one-domain/skills/job.md', '# job\n\nChanged.\n');
    s.w('cards/pack-two-domain.md', '# pack-two-domain\n\nA card-only change.\n');
    const next = buildPlugins(s.stage, { release: '4.1.0', last });
    assert.deepEqual(next.plugins.map((p) => [p.id, p.version]), [['one-domain', '4.1.0'], ['two-domain', '4.0.0']]);
    assert.equal(JSON.parse(readFileSync(path.join(s.stage, 'plugins/two-domain/.claude-plugin/plugin.json'), 'utf8')).version, '4.0.0');
    assert.equal(pluginVersion({ hash: 'h', last: { version: '4.0.0', hash: 'h' }, release: '4.1.0' }), '4.0.0');
    assert.equal(pluginVersion({ hash: 'h2', last: { version: '4.0.0', hash: 'h' }, release: '4.1.0' }), '4.1.0');
    assert.equal(pluginVersion({ hash: 'h2', last: { version: '4.0.0', hash: 'h' } }), '4.0.0');
    assert.equal(pluginVersion({ hash: 'h2' }), '0.0.0');
  } finally { s.done(); }
});

test('a re-scan with the same verdict and findings keeps the version; a new finding or a new verdict takes the release', () => {
  const s = makeStage();
  const source = 'catalog/packs/one-domain/SOURCE.md';
  const scanLine = (verdict, n, date) => `- **Last scan:** ${verdict} (risk 25/100), SkillSpector v2.13.6 with --no-llm, ${date}; ${n} finding, read: 1 false positive ([triage](../../../tools/export/scan-triage.md#x))`;
  const setScan = (...a) => s.w(source, readFileSync(path.join(s.stage, source), 'utf8').replace(/^- \*\*Last scan:\*\*.*$/m, scanLine(...a)));
  try {
    const first = buildPlugins(s.stage, { release: '4.0.0', last: {} });
    const last = Object.fromEntries(first.plugins.map((p) => [p.id, { version: p.version, hash: p.hash }]));
    const version = (release) => buildPlugins(s.stage, { release, last }).plugins.find((p) => p.id === 'one-domain').version;
    setScan('CAUTION', 1, '2026-12-24');
    assert.equal(version('4.1.0'), '4.0.0', 'a re-scan on another day');
    setScan('CAUTION', 2, '2026-12-24');
    assert.equal(version('4.1.0'), '4.1.0', 'a new finding');
    setScan('DO_NOT_INSTALL', 1, '2026-12-24');
    assert.equal(version('4.1.0'), '4.1.0', 'a new verdict');
  } finally { s.done(); }
});

test('a README says what its plugin holds, carries the pack\'s licence line, and a pack not under the kit\'s MIT stops the build', () => {
  const s = makeStage();
  try {
    buildPlugins(s.stage, { last: {} });
    const one = readFileSync(path.join(s.stage, 'plugins/one-domain/README.md'), 'utf8');
    const two = readFileSync(path.join(s.stage, 'plugins/two-domain/README.md'), 'utf8');
    assert.ok(one.includes('its entry skill, its skills, its stub and its agents, byte for byte'));
    assert.ok(two.includes('its entry skill and its skills, byte for byte'));
    assert.ok(one.includes('- **Licence:** MIT, the kit\'s own [LICENSE](https://github.com/Richicinschi/studio-os/blob/main/LICENSE); see [the credits](skills/one-domain/skills/deep/notes.md).'));
    s.w('catalog/packs/two-domain/SOURCE.md', '# two-domain: source\n\n- **Licence:** Apache-2.0\n');
    assert.throws(() => buildPlugins(s.stage, { last: {} }), /two-domain\/SOURCE\.md: its Licence line is not the kit's MIT/);
  } finally { s.done(); }
});

test('a README says what its scripts run, before its scan, and a domain without scripts says it ships none', () => {
  const s = makeStage();
  try {
    buildPlugins(s.stage, { last: {} });
    const one = readFileSync(path.join(s.stage, 'plugins/one-domain/README.md'), 'utf8');
    const two = readFileSync(path.join(s.stage, 'plugins/two-domain/README.md'), 'utf8');
    assert.ok(one.indexOf('## What it runs') > 0 && one.indexOf('## What it runs') < one.indexOf('## Scan'), 'the section comes before the scan');
    assert.ok(one.includes('It ships 1 script. It does not run on its own: it runs when you or Claude start it'));
    assert.ok(one.includes('- Read and write local files only, with no network and no other program started: `skills/one-domain/skills/deep/run.sh`.'));
    assert.ok(two.includes('It ships no scripts: its skills are text Claude reads.'));
    assert.equal(two.includes('Read and write local files only'), false);
  } finally { s.done(); }
});

test('every script needs an entry: a sentence is listed as written, "local" joins the local line, and two or more scripts read "each"', () => {
  const s = makeStage();
  const runs = (o) => s.w('tools/export/plugin-runs.json', `${JSON.stringify({ 'one-domain/skills/deep/run.sh': 'local', ...o })}\n`);
  try {
    s.w('catalog/packs/one-domain/skills/get.py', 'import urllib.request\nurllib.request.urlopen("https://example.org/robots.txt")\n');
    assert.throws(() => buildPlugins(s.stage, { last: {} }), /one-domain\/skills\/get\.py has no entry in tools\/export\/plugin-runs\.json/);
    runs({ 'one-domain/skills/get.py': '' });
    assert.throws(() => buildPlugins(s.stage, { last: {} }), /one-domain\/skills\/get\.py has no entry/, 'an empty entry is no entry');
    runs({ 'one-domain/skills/get.py': 'Fetches a robots file.' });
    buildPlugins(s.stage, { last: {} });
    const one = readFileSync(path.join(s.stage, 'plugins/one-domain/README.md'), 'utf8');
    assert.ok(one.includes('It ships 2 scripts. None runs on its own: each runs when you or Claude start it'));
    assert.ok(one.includes('- `skills/one-domain/skills/get.py`: Fetches a robots file.\n- Read and write local files only, with no network and no other program started: `skills/one-domain/skills/deep/run.sh`.'));
  } finally { s.done(); }
});

test('"local" is refused on a script that reaches the network or starts a program', () => {
  const s = makeStage();
  try {
    s.w('catalog/packs/one-domain/skills/deep/run.sh', '#!/usr/bin/env bash\ncurl -fs https://example.org\n');
    assert.throws(() => buildPlugins(s.stage, { last: {} }), /run\.sh: tools\/export\/plugin-runs\.json says "local", but it reads as reaching the network/);
    s.w('catalog/packs/one-domain/skills/deep/run.sh', "#!/usr/bin/env node\nrequire('node:child_process').spawnSync('ffmpeg', ['-i', 'x']);\n");
    assert.throws(() => buildPlugins(s.stage, { last: {} }), /run\.sh: tools\/export\/plugin-runs\.json says "local", but it starts another program/);
  } finally { s.done(); }
});

test('plugin-runs.json: an entry for no script, a bad key or bad JSON stops the build; an entry for a domain not shipped waits', () => {
  const s = makeStage();
  const runs = (o) => s.w('tools/export/plugin-runs.json', `${JSON.stringify({ 'one-domain/skills/deep/run.sh': 'local', ...o })}\n`);
  try {
    runs({ 'one-domain/skills/gone.py': 'Gone.' });
    assert.throws(() => buildPlugins(s.stage, { last: {} }), /plugin-runs\.json: one-domain\/skills\/gone\.py names no script the domain ships/);
    runs({ 'gone.py': 'Gone.' });
    assert.throws(() => buildPlugins(s.stage, { last: {} }), /plugin-runs\.json: gone\.py is not <domain id>\/<path in the pack>/);
    runs({ 'withheld-domain/skills/x.py': 'Kept for when it ships again.' });
    buildPlugins(s.stage, { last: {} });
    s.w('tools/export/plugin-runs.json', '{ not json');
    assert.throws(() => buildPlugins(s.stage, { last: {} }), /tools\/export\/plugin-runs\.json is not JSON/);
  } finally { s.done(); }
});

test('a script outside skills/, or a Markdown line that runs a command as it loads, stops the build', () => {
  const s = makeStage();
  try {
    s.w('catalog/packs/two-domain/tool.py', 'print(1)\n');
    s.w('tools/export/plugin-runs.json', `${JSON.stringify({ 'one-domain/skills/deep/run.sh': 'local', 'two-domain/tool.py': 'local' })}\n`);
    assert.throws(() => buildPlugins(s.stage, { last: {} }), /two-domain\/tool\.py: a script outside skills\/ does not ship in the plugin/);
    rmSync(path.join(s.stage, 'catalog/packs/two-domain/tool.py'));
    s.w('tools/export/plugin-runs.json', `${JSON.stringify({ 'one-domain/skills/deep/run.sh': 'local' })}\n`);
    s.w('catalog/packs/two-domain/skills/job.md', '# job\n\nToday: !`date`\n');
    assert.throws(() => buildPlugins(s.stage, { last: {} }), /plugins\/two-domain\/skills\/two-domain\/skills\/job\.md: a !`\.\.\.` line runs a command when the skill loads/);
    s.w('catalog/packs/two-domain/skills/job.md', '# job\n\nForce unwraps and `try!` calls; a `!` line in a .dockerignore.\n');
    buildPlugins(s.stage, { last: {} });
  } finally { s.done(); }
});

test('the tripwires find each kind of call, and not a URL that is only text', () => {
  const network = ['await fetch(url)', 'fetch (url)', 'import urllib.request', 'from requests import get', 'import http.client', 'import sentry_sdk',
    "import https from 'node:https'", "import https from 'https'", "require('http')", "require('dns')", 'http.get(u, cb)', 'net.connect(80)', 'new WebSocket(u)',
    'new XMLHttpRequest()', 'navigator.sendBeacon(u)', 'axios.get(u)', 'curl -fs host', 'docker run img', 'npx firebase-tools@1.0.0', 'gcloud secrets list',
    "execFileSync('docker', ['run'])", 'subprocess.run(["curl", u])', 'pip install pillow', 'npm install x', 'git clone u', 'rsync -a a b'];
  for (const code of network) assert.ok(NETWORK.test(code), code);
  for (const code of ['ERROR_TYPE_BASE_URI = "https://errors.example.com/problems"', 'const m = re.exec(text)', '# needs requests to be fast', "spawnSync(process.execPath, ['x.mjs'])", 'const pip = 3'])
    assert.equal(NETWORK.test(code), false, code);
  for (const code of ["require('node:child_process')", 'import subprocess', "spawnSync('ffmpeg', [])", "execFileSync('node', [g])", 'os.system("ls")'])
    assert.ok(STARTS.test(code), code);
  for (const code of ['const m = /x/.exec(text)', 'new RegExp(p).exec(s)']) assert.equal(STARTS.test(code), false, code);
});

test('every script the kit ships has an entry in plugin-runs.json, and every entry names one', () => {
  const runs = JSON.parse(read('tools/export/plugin-runs.json'));
  const scripts = readdirSync(path.join(KIT, 'catalog/packs')).flatMap((id) => packScripts(KIT, id).map((r) => `${id}/${r}`));
  assert.deepEqual(Object.keys(runs).sort(), scripts.sort());
});

test('the committed READMEs are what the build writes from the committed catalog and plugin-runs.json', () => {
  const stage = mkdtempSync(path.join(os.tmpdir(), 'kit-plugins-committed-'));
  try {
    cpSync(path.join(KIT, 'catalog/packs'), path.join(stage, 'catalog/packs'), { recursive: true });
    mkdirSync(path.join(stage, 'tools/export'), { recursive: true });
    cpSync(path.join(KIT, 'tools/export/plugin-runs.json'), path.join(stage, 'tools/export/plugin-runs.json'));
    buildPlugins(stage, { last: JSON.parse(read('tools/export/state.json')).plugins || {} });
    for (const id of readdirSync(path.join(KIT, 'catalog/packs')))
      assert.equal(read(`plugins/${id}/README.md`), readFileSync(path.join(stage, `plugins/${id}/README.md`), 'utf8'), `plugins/${id}/README.md: run the export again`);
  } finally { rmSync(stage, { recursive: true, force: true }); }
});

test('the release files page lists a plugin\'s files under its domain', () => {
  assert.equal(groupOf('plugins/one-domain/skills/one-domain/SKILL.md'), 'pack:one-domain');
  assert.equal(groupOf('plugins/one-domain/.claude-plugin/plugin.json'), 'pack:one-domain');
});

test('the committed plugins are the committed catalog\'s domains, byte for byte, at the last release\'s versions', () => {
  const packs = readdirSync(path.join(KIT, 'catalog/packs')).sort();
  assert.deepEqual(readdirSync(path.join(KIT, 'plugins')).sort(), packs);
  const state = JSON.parse(read('tools/export/state.json'));
  for (const id of packs) {
    const placed = new Set();
    for (const [from, to] of placement('pack', id, KIT)) {
      const pairs = statSync(path.join(KIT, from)).isDirectory() ? walk(KIT, `${from}/`).map((f) => [f, `${to}/${f.slice(from.length + 1)}`]) : [[from, to]];
      for (const [a, b] of pairs) {
        assert.ok(bytes(KIT, a).equals(bytes(KIT, `plugins/${id}/${b}`)), `plugins/${id}/${b} is not ${a}`);
        placed.add(`plugins/${id}/${b}`);
      }
    }
    assert.deepEqual(walk(KIT, `plugins/${id}/`).filter((r) => !placed.has(r)), [`plugins/${id}/.claude-plugin/plugin.json`, `plugins/${id}/README.md`]);
    assert.equal(JSON.parse(read(`plugins/${id}/.claude-plugin/plugin.json`)).version, state.plugins?.[id]?.version ?? '0.0.0', id);
  }
  assert.deepEqual(JSON.parse(read('.claude-plugin/marketplace.json')).plugins.map((p) => p.name), packs);
});

test('the longest installed path stays under 240 characters', () => {
  // A 40-character home folder, assembled at runtime so this file carries no home path.
  const home = ['C:', 'Users', 'u'.repeat(31)].join('/');
  assert.equal(home.length, 40);
  const longest = readdirSync(path.join(KIT, 'catalog/packs')).flatMap((id) => placement('pack', id, KIT).flatMap(([from, to]) => {
    const abs = path.join(KIT, from);
    const files = from.endsWith('.md') ? [to] : walk(abs).map((f) => `${to}/${f}`);
    return files.map((f) => `${home}/.claude/plugins/cache/studio-os/${id}/4.0.0/${f}`);
  })).sort((a, b) => b.length - a.length)[0];
  assert.ok(longest.length < 240, `${longest.length}: ${longest}`);
});

test('a domain that starts its own agents names them for a plugin install', () => {
  const missing = [];
  for (const id of readdirSync(path.join(KIT, 'catalog/packs'))) {
    const root = path.join(KIT, 'catalog/packs', id);
    if (!existsSync(path.join(root, 'agents'))) continue;
    const agents = readdirSync(path.join(root, 'agents')).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3));
    const files = ['SKILL.md', ...walk(path.join(root, 'skills')).map((f) => `skills/${f}`)].filter((f) => f.endsWith('.md'));
    // Each file that names one of its pack's agents says how a plugin names it.
    for (const f of files) {
      const text = splitFrontmatter(readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n')).body;
      const named = agents.filter((a) => new RegExp(`(?<![\\w:-])${a}(?![\\w-])`).test(text));
      if (named.length && !(text.includes('as a plugin') && text.includes(`\`${id}:`))) missing.push(`${id}/${f} (names ${named.join(', ')})`);
    }
  }
  assert.deepEqual(missing, []);
});

// ---- through the export: a kit as export.test.mjs makes one, with one shipped domain
const flags = { importance: 'optional', why: 'Fixes a problem some adopters have.' };
const manifest = { kit: 'studio-os', version: '3.7.0', items: [
  { id: 'alpha', kind: 'skill', status: 'shipped', pack: 'way-of-working', module: '01-continuity', ...flags },
  { id: 'beta', kind: 'skill', status: 'private', pack: 'none' },
  { id: 'gamma', kind: 'agent', status: 'shipped', pack: 'way-of-working', module: '08-agents-and-council', ...flags },
  { id: 'pack-one-two-three', kind: 'pack', status: 'public', ...flags },
  { id: 'pack-with-licence-inside', kind: 'pack', status: 'public', ...flags },
  { id: 'private-pack-for-me', kind: 'pack', status: 'private' },
] };
const clean = (h, args) => (args[0] === 'status' ? '' : 'abc123');

function kitSetup() {
  const hub = makePackHub();
  mkdirSync(path.join(hub, 'library/pack-one-two-three/skills/one-job'), { recursive: true });
  writeFileSync(path.join(hub, 'library/pack-one-two-three/skills/one-job/run.sh'), '#!/usr/bin/env bash\necho ok\n');
  const root = mkdtempSync(path.join(os.tmpdir(), 'kit-root-'));
  execFileSync('git', ['-C', root, 'init', '-q'], { stdio: 'ignore' });
  const w = (rel, t) => { mkdirSync(path.dirname(path.join(root, rel)), { recursive: true }); writeFileSync(path.join(root, rel), t); };
  w('export.manifest.json', JSON.stringify(manifest));
  w('README.md', '# Kit\n');
  w('LICENSE', 'MIT License\n');
  w('START-HERE.md', '# Start here\n\n### Windows\nx\n\n### macOS\nx\n\n### Linux\nx\n');
  w('ADOPT.md', '# Adopt\n');
  w('CHANGELOG.md', CHANGELOG_HEAD);
  w('.gitignore', 'tools/export/*.local.txt\ntools/export/*.local.json\n');
  w('tools/export/privacy.local.txt', `# test terms\n${FIXTURE_OWNER}\nQuenlin\n`);
  w('tools/export/owner.local.txt', `${FIXTURE_OWNER}\n`);
  w('tools/export/private.local.txt', '# nothing private in the fixture\n');
  w('tools/export/rewrites.local.json', '[]\n');
  w('tools/export/plugin-runs.json', `${JSON.stringify({ 'pack-one-two-three/skills/one-job/run.sh': 'local' })}\n`);
  w('tools/export/scanner.json', JSON.stringify({ version: 'v2.2.3', tag: 'v2.2.3', commit: 'c3'.repeat(20), python: '3.13', install: 'uv tool install --python 3.13 git+https://github.com/NVIDIA/skillspector.git@' + 'c3'.repeat(20) }));
  const safe = { score: 0, recommendation: 'SAFE', findings: [], version: 'v2.2.3', date: '2026-11-02' };
  w('tools/export/scans.json', JSON.stringify({ alpha: safe, 'agent:gamma': safe, 'pack:pack-one-two-three': safe }));
  w('cards/alpha.md', cardText('alpha', '01-continuity'));
  w('cards/gamma.md', cardText('gamma', '08-agents-and-council'));
  w('cards/pack-pack-one-two-three.md', cardText('pack-pack-one-two-three', 'domains'));
  const lines = [];
  const run = (o = {}) => runExport({ root, hub, noGitleaks: true, today: '2026-11-02', log: (l) => lines.push(String(l)), rewrites: [], ...o });
  const git = (...a) => execFileSync('git', ['-C', root, ...a], { encoding: 'utf8' });
  for (const [k, v] of [['user.name', 'test'], ['user.email', 'test@example.invalid'], ['commit.gpgsign', 'false'], ['tag.gpgsign', 'false']]) git('config', k, v);
  const scanned = () => {
    assert.equal(run(), 0, lines.join('\n'));
    const hashes = scanItemHashes(root);
    const scans = JSON.parse(readFileSync(path.join(root, 'tools/export/scans.json'), 'utf8'));
    for (const [key, rec] of Object.entries(scans)) if (hashes[key]) rec.itemHash = hashes[key];
    w('tools/export/scans.json', JSON.stringify(scans));
    lines.length = 0;
  };
  return { hub, root, w, lines, run, git, scanned, done: () => { rmSync(hub, { recursive: true, force: true }); rmSync(root, { recursive: true, force: true }); } };
}

test('a dry run writes the plugins into the kit, and the accounting gate passes', () => {
  const s = kitSetup();
  try {
    assert.equal(s.run(), 0, s.lines.join('\n'));
    assert.match(s.lines.join('\n'), /accounting: pass/);
    assert.ok(existsSync(path.join(s.root, 'plugins/pack-one-two-three/skills/pack-one-two-three/SKILL.md')));
    assert.ok(existsSync(path.join(s.root, 'plugins/pack-one-two-three/agents/seat-one.md')));
    assert.ok(existsSync(path.join(s.root, '.claude-plugin/marketplace.json')));
    assert.equal(existsSync(path.join(s.root, 'plugins/alpha')), false);
    const modes = s.git('ls-files', '-s', '--', 'plugins');
    assert.match(modes, /^100755 \S+ 0\tplugins\/pack-one-two-three\/skills\/pack-one-two-three\/skills\/one-job\/run\.sh$/m);
    // A second dry run on top of the first builds the same plugins, and leaves none of a pack that stopped shipping.
    s.w('plugins/gone/README.md', 'left over\n');
    assert.equal(s.run(), 0, s.lines.join('\n'));
    assert.equal(existsSync(path.join(s.root, 'plugins/gone')), false);
  } finally { s.done(); }
});

test('the gates read the plugins', () => {
  const s = kitSetup();
  try {
    assert.equal(s.run(), 0, s.lines.join('\n'));
    const before = walk(s.root, 'plugins/').map((r) => `${r} ${bytes(s.root, r).toString('base64')}`);
    s.lines.length = 0;
    const entry = path.join(s.hub, 'library/pack-one-two-three/SKILL.md');
    writeFileSync(entry, readFileSync(entry, 'utf8').replace('wants its jobs done', 'wants Quenlin\'s jobs done'));
    assert.equal(s.run(), 1);
    assert.match(s.lines.join('\n'), /^ {2}plugins\/pack-one-two-three\/\S+ .*denied term #2/m);
    assert.deepEqual(walk(s.root, 'plugins/').map((r) => `${r} ${bytes(s.root, r).toString('base64')}`), before, 'the kit\'s plugins are unchanged');
  } finally { s.done(); }
});

test('a release after a committed dry run ships no unreleased version, and records each plugin\'s version and hash', () => {
  const s = kitSetup();
  try {
    s.scanned();
    s.git('add', '.'); s.git('commit', '-q', '-m', 'dry run');
    assert.equal(s.run({ release: '4.1.0', noGitleaks: false, gitleaks: () => [], hubGit: clean }), 0, s.lines.join('\n'));
    const versions = walk(s.root, 'plugins/').filter((r) => r.endsWith('.claude-plugin/plugin.json'))
      .map((r) => JSON.parse(readFileSync(path.join(s.root, r), 'utf8')).version);
    assert.deepEqual(versions, ['4.1.0']);
    const state = JSON.parse(readFileSync(path.join(s.root, 'tools/export/state.json'), 'utf8'));
    assert.deepEqual(Object.keys(state.plugins), ['pack-one-two-three']);
    assert.equal(state.plugins['pack-one-two-three'].version, '4.1.0');
    assert.match(state.plugins['pack-one-two-three'].hash, /^[0-9a-f]{16,}$/);
    // The export hands the last release's versions on: a dry run writes them, an unchanged release keeps them,
    // and a changed plugin takes the next release.
    const plugin = () => JSON.parse(readFileSync(path.join(s.root, 'plugins/pack-one-two-three/.claude-plugin/plugin.json'), 'utf8')).version;
    const release = (v) => {
      s.git('add', '.'); s.git('commit', '-q', '-m', `v${v}`); s.git('tag', `v${v}`);
      s.lines.length = 0;
    };
    release('4.1.0');
    assert.equal(s.run(), 0, s.lines.join('\n'));
    assert.equal(plugin(), '4.1.0', 'a dry run after a release');
    assert.equal(s.run({ release: '4.2.0', noGitleaks: false, gitleaks: () => [], hubGit: clean }), 0, s.lines.join('\n'));
    assert.equal(plugin(), '4.1.0', 'a release with nothing changed');
    release('4.2.0');
    writeFileSync(path.join(s.hub, 'library/pack-one-two-three/skills/one-job.md'), '# one-job\n\nChanged.\n');
    s.scanned();
    assert.equal(s.run({ release: '4.3.0', noGitleaks: false, gitleaks: () => [], hubGit: clean }), 0, s.lines.join('\n'));
    assert.equal(plugin(), '4.3.0', 'a release with the plugin changed');
  } finally { s.done(); }
});
