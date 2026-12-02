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
const SAY = ['"Start with a context check-up"', '"Start with continuity"', '"Start the adoption"', '"Compare my setup with the kit"'];
const DOORS = ['Context check-up', 'The short path', 'Guided adoption', 'Compare and take the gaps', 'One item'];
test('the first screen names the ways in, before the phase table', () => {
  const r = read('README.md');
  const end = r.indexOf('| Phase | What happens |');
  assert.ok(end > 0);
  has(r.slice(0, end), [...SAY, ...DOORS.map((d) => `**${d}**`), '`adopt <item>`']);
  assert.equal(r.slice(0, end).split('| Way in | Say | First result |').length - 1, 1);
  has(r.slice(0, end), ['with the contradictions settled on your yes |', '| "Start with continuity" | A fresh session answers "where did we stop?" from your files |', '| Your first wave, chosen, installed and proved |', '| Same, partly or missing for each practice; you take only the gaps |', '| It is scanned, and you are walked through its card |']);
});
test('the section lists the same five doors, and no other', () => {
  const s = read('README.md').split('\n## Ways in\n')[1].split('\n## ')[0];
  assert.deepEqual([...s.matchAll(/^- \*\*([^*]+?):\*\*/gm)].map((m) => m[1]), DOORS);
  has(flat(s), SAY);
  assert.ok(!/full adoption/i.test(flat(read('README.md'))), 'one name for it: guided adoption');
  has(flat(s), ['Nothing of yours changes without your yes to that change. It includes the scanner, as every install does.', 'nothing else is installed but the scanner, which every install needs.', 'lists by name the places that tell it what to do, reads the ones you say yes to', 'a script from the kit reads your setup, opens no secret or data file, and prints names, descriptions and headings', 'Claude asks whether a company or a school has rules for your files, what you do and what goes wrong,']);
});
test('a web-chat reader is sent to the web path, not to a sentence that needs Claude Code', () => {
  const first = flat(read('README.md').split('| Phase | What happens |')[0]);
  inOrder(first, ['| Way in | Say | First result |', 'You say these sentences in Claude Code', 'the free claude.ai plan does not include it', '[If you only use claude.ai](START-HERE.md#if-you-only-use-claudeai)']);
  has(first, ['You say these sentences in Claude Code, opened in the kit folder ([START-HERE.md](START-HERE.md) shows how, step by step).', 'Claude in a terminal, a window on your computer where you type commands', 'plans, account, attribution and where session content goes").', 'Only a web chat? Start at', 'nothing to install.']);
});
test('who it is for leads with beginners and the web chat, then the fits', () => {
  const who = flat(read('README.md')).split('## Who it is for')[1].split('## ')[0].trim();
  assert.ok(who.startsWith('Beginners first:'));
  inOrder(who, ['in a web chat', 'copy text back and forth', 'for the rest of life', 'People who already use Claude Code, too. They keep losing time to the same things:', 'software, data and machine-learning work', 'The web chat is the first rung, not the whole kit: the full kit needs Claude Code']);
});
test('the quick start names the sentences, and the claims are not more than was tried', () => {
  const q = flat(read('README.md')).split('## Quick start')[1].split('## ')[0];
  has(q, ['Then say **"Start with a context check-up"** if you are new to this, **"Start with continuity"** for the short path, **"Start the adoption"** for the guided adoption, or **"Compare my setup with the kit"** if you already built a setup.']);
  assert.ok(!/\b(saves|faster|cheaper)\b/i.test(flat(read('README.md'))));
});
