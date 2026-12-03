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

// tools/export/test/cards-plugin-route.test.mjs
// v4.0.0 (public issue #27): each domain card offers the domain as a Claude Code plugin beside the copy, written
// into a snapshot in the setup by tools/plugin-snapshot.mjs from files unchanged since a check before the scan,
// installed from there, checked,
// recorded, updated and taken out again.
import { readdirSync } from 'node:fs';
import { allowedFigures } from '../card-tokens.mjs';
import { phaseLoads, FIRST_QUESTION_LIMIT } from '../phase-loads.mjs';

const features = JSON.parse(read('catalog/features.json'));
const domains = features.domains.map((d) => d.id);
const section = (card, heading) => {
  const body = card.split(`\n## ${heading}\n`)[1];
  assert.ok(body !== undefined, `no ## ${heading}`);
  return body.split(/\n## /)[0];
};
const card = (id) => read(`cards/pack-${id}.md`);
const dirs = (rel, pick) => {
  const dir = path.join(KIT, rel);
  return existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).filter(pick).map((e) => e.name).sort() : [];
};
const stubsOf = (id) => dirs(`catalog/packs/${id}/stubs`, (e) => e.isDirectory());
const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

// A plugin from a folder loads in place from that folder at every session start (docs/facts.md), so the route
// installs from a snapshot the tool writes only from files unchanged since its check before the scan, never from
// GitHub or the kit folder, and every
// step that keeps it safe stands in the card, in order: dropping one goes red.
test('the plugin route installs from a snapshot of the bytes the scan read, and stops on anything else', () => {
  for (const id of domains) {
    const text = card(id);
    const steps = flat(section(text, 'Steps'));
    const undo = flat(section(text, 'Undo'));
    const copyStep = Number(/in place of step (\d+)\./.exec(steps)[1]);
    assert.equal(text.includes('Richicinschi/studio-os'), false, `${id}: a marketplace from GitHub installs what nobody scanned`);
    assert.equal(text.includes('marketplace add <your kit folder>'), false, `${id}: a marketplace from the kit folder changes with every pull`);
    assert.equal(/copies the kit's `\.claude-plugin\/`/.test(steps), false, `${id}: a hand copy of the kit's plugin is not checked against the scan`);
    has(steps, ['never from the kit folder itself, where a later `git pull` would change it unscanned']);
    // The check and its hash come before the scan, the write after every step before the replaced copy step,
    // the marketplace check before anything is written.
    inOrder(steps, [
      '**Claude:** before the scan in step 1, runs `claude plugin marketplace list --json`: a `my-studio-os` whose `path` is not `<setup>/adoption/plugins` stops the route here',
      '(uninstall each `<name>@my-studio-os` that `claude plugin list --json` shows, then `claude plugin marketplace remove my-studio-os`)',
      `Then \`node tools/plugin-snapshot.mjs . <setup> ${id}\`, shown to you: it checks the kit's plugin file by file against the pack`,
      'refuses any other file and any `plugin.json` key that could load more, and prints a hash.',
      `**Claude:** after step ${copyStep - 1}, on your yes, runs it again with \`--yes --expect <that hash>\`: it writes the snapshot only if the files are still those it checked before your scan. A refusal or an error stops the route, with nothing installed.`,
      '`claude plugin marketplace add <setup>/adoption/plugins` if it is not there yet',
      `\`claude plugin install ${id}@my-studio-os --scope user\` on your yes`,
      `and \`claude plugin details ${id}@my-studio-os\`, shown to you:`,
      'no hooks, no MCP servers, no LSP servers. Anything else stops the route.',
      // One plugin list gives the version to record and, after the record, where the plugin loads from: the tool
      // flags any folder but the snapshot's.
      '`claude plugin list --json > <setup>/adoption/plugins/list.json` in the setup',
      'adds the row to `adoption/decisions.md`',
      `\`node tools/installed.mjs record <setup> pack-${id} ADOPT --plugin ${id}@my-studio-os --plugin-version <its version in list.json> --scope user\``,
      `then \`node tools/installed.mjs check <setup> pack-${id} --plugins-json <setup>/adoption/plugins/list.json\`: anything but "it loads from its snapshot folder" stops the route, through the Undo.`,
      '`/reload-plugins`',
    ]);
    // A first install that stops before step 4's record has nothing to undo; an update, or a stop at step 4's
    // check, comes after a record and goes through the Undo.
    inOrder(steps, ['**If a first install stops after plugin step 2, before step 4\'s record** (an update stops through the Undo):',
      `\`claude plugin uninstall ${id}@my-studio-os --scope user --keep-data\` if it was installed`, `then \`node tools/plugin-snapshot.mjs --remove <setup> ${id} --yes\``,
      'adds a row to `adoption/decisions.md` saying why']);
    inOrder(steps, ['**To update the plugin:**', '`git pull` in the kit folder first, then plugin step 1,',
      copyStep - 1 === 1 ? 'step 1 (a new scan)' : `steps 1 to ${copyStep - 1} (a new scan first)`, 'and plugin step 2;',
      '`claude plugin marketplace update my-studio-os`', 'plugin steps 3 (from `claude plugin details`) and 4 again']);
    assert.equal(steps.includes(`\`claude plugin update ${id}@my-studio-os\``), false, `${id}: an update reads the snapshot in place; claude plugin update has nothing to do`);
    inOrder(undo, [`\`node tools/installed.mjs undo <setup> pack-${id}\``, `\`claude plugin uninstall ${id}@my-studio-os --scope user --keep-data\``,
      '`claude plugin list --json > <setup>/adoption/plugins/list.json`', '--yes --plugins-json <setup>/adoption/plugins/list.json',
      `\`node tools/plugin-snapshot.mjs --remove <setup> ${id} --yes\``, 'add the row to `adoption/decisions.md`', '`claude plugin marketplace remove my-studio-os`']);
    // The Check, and every update (which reruns plugin step 4), read where the plugin loads from with the tool.
    has(flat(section(text, 'Check')), ['**As a plugin:** plugin step 4\'s list and check, with the same answer;']);
    // The snapshot's marketplace is my-studio-os, never studio-os, the kit's own marketplace: adding the kit
    // folder or GitHub under that name would repoint it.
    assert.equal(/(?<!my-)studio-os/.test(text.replaceAll('Richicinschi/studio-os', '')), false, `${id}: names the kit's own marketplace, studio-os`);
  }
});

// What `claude plugin details` must show, counted from the plugin the kit ships: one skill folder for the entry and
// each stub, one file per agent.
test('the plugin route names what `claude plugin details` must show, counted from plugins/<id>/', () => {
  for (const id of domains) {
    const skills = dirs(`plugins/${id}/skills`, (e) => e.isDirectory()).length;
    const agents = dirs(`plugins/${id}/agents`, (e) => e.isFile()).length;
    const stubs = stubsOf(id).length;
    assert.equal(skills, 1 + stubs, `${id}: the entry and each stub`);
    const what = stubs ? (stubs === 1 ? ' and its stub' : ' and its stubs') : '';
    has(flat(section(card(id), 'Steps')), [`shown to you: ${count(skills, 'skill')} (the entry${what}) and ${count(agents, 'agent')}, no hooks, no MCP servers, no LSP servers.`]);
  }
});

test('the plugin route says what it brings', () => {
  for (const id of domains) {
    const steps = flat(section(card(id), 'Steps'));
    const full = allowedFigures(KIT, `pack-${id}`, features).get('entry plus every agent and stub description')
      ?? allowedFigures(KIT, `pack-${id}`, features).get('entry plus every agent description');
    has(steps, ['The plugin is the whole domain as it is: ADOPT, never ADAPT,']);
    const domain = features.domains.find((d) => d.id === id);
    has(steps, [{ 0: 'with no agents', 1: 'with its one agent' }[domain.agents.length] ?? `with all ${domain.agents.length} of its agents`]);
    assert.match(steps, new RegExp(`about ${full.toLocaleString('en-US')} tokens every session \\(estimate: the entry's`), `${id}: the always-on cost, ${full}, and what it counts`);
    has(steps, ['names are not counted, and plugin step 3\'s `claude plugin details` gives Claude Code\'s own figure', 'for every project (`--scope user`), whatever you answered to "Where?"']);
    for (const stub of stubsOf(id)) has(steps, [`\`/${id}:${stub}\``]);
    // The kit counts a stub started by name as nothing, Claude Code's details count it: the card says why the two differ.
    const byName = stubsOf(id).filter((s) => !allowedFigures(KIT, `pack-${id}`, features).get(`stub description ${s}`));
    if (byName.length) has(steps, ['a stub you start by name adds none, as its description stays out of context, though `plugin details` counts it']);
  }
});

// The kit folder or GitHub as the marketplace loads whatever the next pull brings. Whatever form a line takes
// (`./`, `"$KIT"`, a URL, a line break inside the command), every `marketplace add` in the kit names the snapshot,
// but for the few listed here, each with its reason and the exact number of such lines in that file.
const MARKETPLACE_ADD_ELSEWHERE = new Map([
  // A third-party plugin the Firebase domain itself proposes, on the person's yes; it is not the kit's marketplace.
  ['catalog/packs/mobile-apps-flutter-firebase/skills/firebase-basics/agent-environments.md', ['firebase/agent-skills', 1]],
  ['plugins/mobile-apps-flutter-firebase/skills/mobile-apps-flutter-firebase/skills/firebase-basics/agent-environments.md', ['firebase/agent-skills', 1]],
  // The record of trial run 11, which added a throwaway folder in a throwaway config folder.
  ['docs/trials.md', ['<folder>', 1]],
]);
test('every `marketplace add` in the kit names the snapshot, never the kit folder or GitHub', () => {
  // Every file but the tests that quote the forbidden forms; a file holding a NUL byte is binary and skipped.
  const allFiles = (rel = '') => readdirSync(path.join(KIT, rel), { withFileTypes: true }).flatMap((e) => {
    const r = rel ? `${rel}/${e.name}` : e.name;
    if (e.name === '.git' || e.name === 'node_modules' || r === 'tools/export/test') return [];
    return e.isDirectory() ? allFiles(r) : [r];
  });
  // UTF-16 by its byte-order mark; otherwise UTF-8, unless a NUL byte says the file is binary.
  const text = (bytes) => {
    if (bytes[0] === 0xff && bytes[1] === 0xfe) return bytes.subarray(2).toString('utf16le');
    if (bytes[0] === 0xfe && bytes[1] === 0xff) return Buffer.from(bytes.subarray(2)).swap16().toString('utf16le');
    return bytes.includes(0) ? null : bytes.toString('utf8');
  };
  const elsewhere = new Map();
  const snapshotIn = new Set();
  for (const f of allFiles()) {
    const t = text(readFileSync(path.join(KIT, f)));
    if (t === null) continue;
    // A shell `\` or PowerShell backtick at a line's end continues the command on the next line.
    for (const m of flat(t.replace(/[\\`]\r?\n/g, ' ')).matchAll(/marketplace\s+add\s+(\S+)/g)) {
      const target = m[1].replace(/[`'",.;:)]+$/, '').replace(/^[`'"(]+/, '');
      if (target === '<setup>/adoption/plugins') { snapshotIn.add(f); continue; }
      assert.equal(MARKETPLACE_ADD_ELSEWHERE.get(f)?.[0], target, `${f}: \`marketplace add ${target}\` names no snapshot`);
      elsewhere.set(f, (elsewhere.get(f) || 0) + 1);
    }
  }
  for (const [f, [, n]] of MARKETPLACE_ADD_ELSEWHERE) assert.equal(elsewhere.get(f) || 0, n, `${f}: listed for ${n} line(s)`);
  for (const id of domains) assert.ok(snapshotIn.has(`cards/pack-${id}.md`), `cards/pack-${id}.md: the walk saw no snapshot line`);
});

test('a card offers the plugin only when no copy is installed', () => {
  for (const id of domains) {
    has(flat(section(card(id), 'Steps')), ['If this domain is already in your skills folder as a copy, take the copy out first (its Undo): both would load, under two names.']);
  }
});

test('vet-and-adopt writes the plugin from the bytes the scan read, and checks the folder that loads', () => {
  const text = flat(read('.claude/skills/vet-and-adopt/SKILL.md'));
  has(text, [
    'As a Claude Code plugin, a domain\'s files are the pack\'s files placed the same way',
    'so it never comes from GitHub or from the kit folder itself',
    'Before the scan (step 1), `node tools/plugin-snapshot.mjs . <setup> <id>` proves the kit\'s `plugins/<id>/` byte-equal to the pack as placed, stubs and agents included, with nothing else in it, and prints a hash',
    'after the scan, the same command with `--yes --expect <hash>` writes the snapshot folder `<setup>/adoption/plugins/` only if those files are unchanged (a change made during the scan and undone before the write is not seen).',
    'the `readFromFolder` that `claude plugin list --json` prints, must be the snapshot\'s `plugins/<id>/`, or the route stops.',
    'An update replaces the snapshot\'s copy only after a new scan.',
    '**A domain as a Claude Code plugin:** `kit: <verdict> <score>/100 · installed: unchanged since the check before the scan (plugin-snapshot)`',
  ]);
});

test('the drill\'s first load still fits, each domain card stays under 4,000 tokens, and START-HERE names the plugin route', () => {
  const first = phaseLoads(KIT)[0];
  assert.ok(first.tokens < FIRST_QUESTION_LIMIT, `${first.tokens}`);
  for (const id of domains) assert.ok(tokens([`cards/pack-${id}.md`]) < 4000, `cards/pack-${id}.md: ${tokens([`cards/pack-${id}.md`])}`);
  has(flat(read('START-HERE.md')), ['as a Claude Code plugin, installed from a snapshot in your setup\'s `adoption/plugins/`, which the kit\'s `tools/plugin-snapshot.mjs` writes after checking the plugin byte for byte against the domain\'s files, and only if those files are unchanged since that check, made before your scan',
    'The undo took the domain out of the snapshot too, so for each plugin the record gives back it names the domain card\'s plugin steps 1 to 4, to run after the restore, with a new scan, without step 4\'s record (the restore put it back).']);
});

// The drill reads where a kit plugin loads from too: its update mode passes the plugin list to installed.mjs check,
// and its setup-check mode names what tools/check-setup.mjs checks. Dropping either goes red.
test('the drill\'s update and setup-check modes read where a kit plugin loads from', () => {
  has(flat(read(`${D}/modes/update.md`)), [
    'When the record holds a domain as a plugin, first run `claude plugin list --json > <setup>/adoption/plugins/list.json` in the setup and add `--plugins-json <setup>/adoption/plugins/list.json`: it then also says whether each such plugin loads from its snapshot folder.',
    'Anything else stops the update for that domain until its card\'s Undo and plugin steps have put it back; say so.',
    'When that command writes no list (no `claude`, or an empty file), run the check without `--plugins-json` and say where the plugins load from could not be checked.',
  ]);
  has(flat(read(`${D}/modes/setup-check.md`)), ['for a domain installed as a plugin whether it loads from its snapshot folder (another folder, or not loaded, fails)']);
});
