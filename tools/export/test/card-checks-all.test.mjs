// tools/export/test/card-checks-all.test.mjs
// Public issue #32, first half: every card's Check can run without the model, or the card says why a
// person checks it. A card has a `check` block (run by tools/check-setup.mjs, tested in
// card-checks.test.mjs), or an entry in tools/export/check-by-person.json with a one-sentence reason. A
// card whose item ships files (a skill, an agent, a domain, or a card with install: lines) always has a
// block: what it put on disk can be read.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseChecks } from '../../check-setup.mjs';

const KIT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const dirs = (r) => (existsSync(path.join(KIT, r)) ? readdirSync(path.join(KIT, r), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name) : []);
const cards = readdirSync(path.join(KIT, 'cards')).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3)).sort();
const checks = Object.fromEntries(cards.map((id) => [id, parseChecks(readFileSync(path.join(KIT, 'cards', `${id}.md`), 'utf8'))]));
const shipsFiles = new Set([
  ...dirs('catalog/skills'),
  ...readdirSync(path.join(KIT, 'catalog/agents')).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3)),
  ...dirs('catalog/packs').map((id) => `pack-${id}`),
  ...cards.filter((id) => checks[id].install.length),
]);
const byPerson = JSON.parse(readFileSync(path.join(KIT, 'tools/export/check-by-person.json'), 'utf8'));

test('each entry in check-by-person.json is a card with no block whose item ships no files, with a one-sentence reason', () => {
  const wrong = [];
  for (const [id, why] of Object.entries(byPerson)) {
    if (!cards.includes(id)) wrong.push(`${id}: no such card`);
    else if (checks[id].steps.length) wrong.push(`${id}: has a check block, so it needs no entry`);
    else if (shipsFiles.has(id)) wrong.push(`${id}: its item ships files, so its Check runs`);
    if (typeof why !== 'string' || !/^[A-Z][^]*\.$/.test(why) || /[.!?] [A-Z]/.test(why) || why.length > 300) wrong.push(`${id}: the reason is not one sentence: ${why}`);
  }
  assert.deepEqual(wrong, []);
  assert.deepEqual(Object.keys(byPerson), Object.keys(byPerson).slice().sort(), 'entries in card order');
});

test('every card\'s Check runs, or the card says why a person checks it', () => {
  const neither = cards.filter((id) => !checks[id].steps.length && !Object.hasOwn(byPerson, id));
  assert.deepEqual(neither, [], `${neither.length} cards have neither a check block nor an entry in tools/export/check-by-person.json`);
});
