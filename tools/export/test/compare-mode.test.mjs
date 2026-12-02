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
import { FIRST_QUESTION_LIMIT } from '../phase-loads.mjs';
const MODE = `${D}/modes/compare.md`;
test('SKILL.md names the compare mode, and the description triggers on it', () => {
  has(flat(read(`${D}/SKILL.md`)), [
    '| Compare mode | `.claude/skills/drill-to-adopt/modes/compare.md` |',
    '"Compare my setup with the kit" means **compare mode**.',
  ]);
  assert.ok(description().includes('"compare my setup with the kit"'));
});
test('the first question is phase 1\'s, asked before anything is read, and the load before it is under the limit', () => {
  const m = flat(read(MODE));
  assert.ok(m.startsWith('## Compare mode: same, partly, missing'));
  inOrder(m, ['1. **Ask,**', '"May I look around your setup folder before I ask anything?', '2. **Look.** On a yes, read now `.claude/skills/drill-to-adopt/phases/1-audit.md`', '3. **Write `adoption/compare.md`**', '4. **What they have that the kit lacks**', '5. **Show it.**', '6. **One question: which gaps.**', '7. **Record.**']);
  assert.ok(!m.slice(0, m.indexOf('2. **Look.**')).includes('1-audit'), 'phase 1 is read on the yes');
  has(m, ['never opens secrets or data files', 'On a no, stop here: `catalog/FEATURES.md` lists every practice, to compare by hand.', 'read now `.claude/skills/drill-to-adopt/phases/1-audit.md` and do all of it after its question, the Detect pass and `adoption/inventory.md` included; an older inventory is written again.', 'Options: yes (Recommended), no, or only one subfolder they name.', 'Before the first file in `adoption/`, when the setup folder is in a git repository, ask the question of `modes/continuity.md`, step 2: whether to keep `adoption/` out of git (read that file now).']);
  const load = tokens([`${D}/SKILL.md`, 'ADOPT.md', MODE]);
  assert.ok(load <= FIRST_QUESTION_LIMIT, `about ${load} tokens`);
});
test('same, partly or missing, with the line that showed it', () => {
  has(flat(read(MODE)), [
    'Round 1 is never asked, and nothing is proposed for them. Every rule in `SKILL.md` holds.',
    'Evidence is the line of Detect\'s output that showed it',
    '4. **What they have that the kit lacks**, from the inventory ("nothing like it in the kit, keep it"): a list under the tables, each line marked "yours, keep it".',
    'one row per section of `catalog/DETECT.md`, domains (a name that starts with `pack-`) left out, under one heading per module of `catalog/features.json`:',
    '| Practice | Same, partly or missing | Evidence | Take it? |',
    'The mark Detect gave decides the second column: **have** is `same`, **partly** is `partly`, **not yet** is `missing`, and no mark is `not checked`.',
    '**a plugin provides one** is `same (a plugin provides one)`, and **partly (a plugin provides one)** is `partly (a plugin provides one)`.',
    'A Detect that asks them something, or could not run, is not asked: its row says `not checked`',
    'never a file\'s content, a value or a path outside their setup',
    'Count the rows and the sections with a command, and quote both counts: they are the same number.',
    'How many are same, partly, missing and not checked; then the rows that are partly or missing.',
    '"yours, keep it"',
    '"missing" is not a fault, and taking nothing is a good answer',
  ]);
});
test('only the gaps they pick, after the scanner, under the strictest reading', () => {
  has(flat(read(MODE)), [
    '"None (Recommended)", as the answer that changes least; "these: give the names or numbers";',
    '`vet-and-adopt` writes each row of `adoption/decisions.md`.',
    'Not sure: none. Write each answer in the last column.',
    'After each install, run the item\'s Detect again and update its mark in `adoption/inventory.md` and in `adoption/compare.md`.',
    'Say that "Start the adoption" later starts after the audit, with this inventory, and keeps what they took.',
    'The scanner first, as continuity mode step 3 says, before the first gap is taken.',
    'each gap they picked goes to `vet-and-adopt` under its card, one at a time, and nothing else is installed',
    'No data rules were asked, so the strictest reading holds (`ADOPT.md`, Rules): nothing leaves the company, no remote, no personal account on work data, until they say otherwise.',
    'node tools/compare-install.mjs <kit path> <installed path>',
    'Never replace theirs: a row that is `same` or `partly` is offered as fold or keep, never as a second copy.',
  ]);
});
test('the rows compare mode lists are the menu\'s items, each with a Detect section', () => {
  const menu = JSON.parse(read('catalog/features.json')).modules.flatMap((m) => m.items.map((i) => i.id)).sort();
  const detect = [...read('catalog/DETECT.md').matchAll(/^## ([a-z0-9-]+): /gm)].map((m) => m[1]).filter((id) => !id.startsWith('pack-')).sort();
  assert.deepEqual(detect, menu);
});
