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

const run12 = () => read('docs/trials.md').split('\n## Run 12: a terse beginner')[1]?.split('\n## ')[0] || '';
test('run 12 records turns, time, tokens, follow-ups, each condition with what showed it, and its limits', () => {
  const run = flat(run12());
  for (const re of [/\d+ turns/, /\d+ minutes/, /[\d,]+ written to the prompt cache/, /[\d,]+ read from it/, /[\d,]+ sent uncached/, /[\d,]+ written by the model/, /[\d,]+ in context at the first reply/, /\d+ follow-up/, /\*\*Result:\*\* [^|*\s][^|*]{10,}/]) assert.match(run, re);
  for (let i = 1; i <= 9; i++) assert.match(run12(), new RegExp(`^\\| P${i} \\| (passed|failed|not reached|not run) \\| [^|\\s][^|]* \\|$`, 'm'), `P${i}`);
  has(run, ['Nothing was judged by a separate agent.', 'The scanner was already there as a small script that runs the pinned version.', 'with project settings only', 'so a command it refused was run by the persona', '**What it did not show:**', '**An invented persona, not a person.**', '**The web path was not tried in a browser,** and neither was copy and paste.', '**One model, one machine.**', '**The scanner\'s install, and the permission prompts of an interactive session.**']);
});
test('no blank of the form is left, the first table has its row, and the old sentence about two personas is true again', () => {
  assert.ok(run12() && !/<[^>]+>/.test(run12()), 'a blank is left');
  assert.match(read('docs/trials.md').split('\n## Setup\n')[0], /^\| Adoption run 12, a terse beginner: the context check-up[^|<>]* \| Windows 10 \| [\d.]+ \| [\d.]+ \| 20\d\d-\d\d-\d\d \| run 12, below \|$/m);
  has(flat(read('docs/trials.md')), ['Run 12 adds one persona outside those two, for the check-up and no further than its record says.']);
});
