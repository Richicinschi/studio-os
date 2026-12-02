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
test('the receipt line: a count from a grep in their setup, carried over, never an answer', () => {
  has(flat(read(`${D}/phases/5-verify.md`)), [
    'adding two lines of your own: "Messages in the first sitting: about N (Claude\'s count)", and',
    'It names kit items, counts and a duration only, never a path, a name, a date or an item from outside the kit; keep it so.',
    '"Follow-up questions in the first sitting: N (counted)"',
    "N is what `grep -cE '^- (look|dig):' \"<setup>/adoption/features.md\"` prints, 0 without the file",
    'a count, never an answer',
    'when an earlier `adoption/receipt.md` has either line, carry it over as it is',
  ]);
});
test('the choices template holds topics only', () => {
  const t = flat(read('templates/adoption/features.md'));
  has(t, ['## Follow-ups <!-- One line per look or dig, such as "- dig: their work". Topics only: never the answer, a path or a name. -->']);
});
