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
import { PHASES } from '../phase-loads.mjs';
const WQ = `${D}/phases/work-questions.md`;
test('phase 2 and the short path read the file, and SKILL.md says when', () => {
  assert.ok(existsSync(path.join(KIT, WQ)));
  assert.ok(PHASES.find((p) => p.key === 'phase2').files.includes(WQ));
  const s = read(`${D}/SKILL.md`);
  assert.ok(s.includes('| An open question (work, problems) | `.claude/skills/drill-to-adopt/phases/work-questions.md` |'));
  const two = read(`${D}/phases/2-decide.md`).split('### Round 1')[1].split('### What they already have')[0];
  has(flat(two), ['2. **Their work, in their words** (`.claude/skills/drill-to-adopt/phases/work-questions.md`): "What is your work, and what should Claude help you with?", with what the audit suggested as a starting point.', '4. **What goes wrong today** (`phases/work-questions.md`):']);
  has(flat(read(`${D}/modes/continuity.md`)), ['in their own words (`.claude/skills/drill-to-adopt/phases/work-questions.md`: read it now)']);
});
test('the sample, the tip once, one dig, accepted after it', () => {
  const t = flat(read(WQ));
  inOrder(t, ['Thin: "', 'Rich: "', '**Say it out loud, once.**', '**Show me, before you tell me.**', '**One dig, on two questions.**', '**The record.**']);
  has(t, [
    'For each open question about their work or what goes wrong today, in any phase or mode.',
    '**A thin and a rich sample.** Say in one line why you ask, then show both before the question:',
    'Thin: "Newsletters." Rich: "A monthly newsletter for a sports club, about 400 readers, written in > Google Docs, kept in `C:\\Club\\newsletter`; each month I search old chats for what we decided last > time."',
    'The rich one tells you what to read, what to leave alone and which problem to fix first.',
    'Before the first such question of a sitting, and never again in it:',
    'Their work and what goes wrong today get at most one dig each, and no other question gets one',
    'After it the answer is taken as it is, one line or not; write what was said, not what you guessed.',
    'A rich answer gets no look and no dig.',
    'one question, for what is still missing from the rich sample, after the look when there was one.',
    'One question per message still holds: a look, a dig and the question itself are three messages.',
    'On Windows, press Win+H;', 'on a Mac, use Dictation;', 'in the Claude app on a phone, tap the microphone.',
  ]);
  assert.equal(t.split('You can talk instead of typing').length - 1, 1);
});
test('a yes to a look is a yes to one folder', () => {
  has(flat(read(WQ)), [
    'ask where the work lives. An answer to the work question is never a yes to look.',
    'Say back what the names show and ask "Is that right?".',
    'ask, as a question of its own, to look at its names.',
    'On a yes, make a names-only listing: file and folder names and counts by file type, no file opened, at most four levels deep, never into a data folder, `.git`, `node_modules`, a virtual environment or a build folder.',
    'A yes to a look is a yes to that one folder\'s names.',
    'A file they name opens on its own yes, and nothing else opens:',
    'never a secret (`.env`, a key, anything named credential or secret) and never a data file (`.csv`, `.parquet`, `.xlsx`, `.db`, `.sqlite`), whoever names it.',
    'Never the answer, never a path, never a name.',
  ]);
});
test('the rules come before any file can open, in every mode that asks about the work', () => {
  const m = read(`${D}/modes/checkup.md`);
  inOrder(flat(m), ['**The rules of their company or school,**', 'What Claude reads is sent to Anthropic', '**Their work, then what goes wrong today:**']);
  const two = flat(read(`${D}/phases/2-decide.md`));
  inOrder(two, ['1. **Their data rules**', 'No file they name opens before these answers.', '2. **Their work, in their words**', '4. **What goes wrong today**']);
  has(two, ['One their rules keep out, or they cannot place, stays closed after: what Claude reads is sent to Anthropic.', 'Their work is the exception, always asked open, before that confirmation.']);
  has(flat(read('ADOPT.md')), ['Their data rules and work first, before anything is placed']);
  assert.ok(description().includes('about their data rules, work and tools'));
  const c = flat(read(`${D}/modes/continuity.md`));
  has(c, ['This path asks no data rules, so it opens no file they name.', 'round 1, step 1: read that step now']);
  assert.ok(c.indexOf('opens no file they name') > c.indexOf('in their own words'), 'stands with the question it limits');
});
test('where the follow-up lines go: never into a file a later run would read as answers', () => {
  has(flat(read(WQ)), [
    'One line for each look they said yes to and each dig you asked, under `## Follow-ups`: in `adoption/features.md`; in check-up mode, `adoption/checkup.md`; in continuity mode, none (it has no receipt).',
    '`- look: their work`', '`- dig: their work`', '`- dig: what goes wrong`',
  ]);
  assert.ok(!read(WQ).includes('inventory.md'), 'SKILL.md reads an inventory with anything beyond "Continuity path" as a finished phase 1');
});
test('every product the tip names is a dated fact', () => {
  const section = (read('docs/facts.md').split('\n## Dictation: talking instead of typing\n')[1] || '').split('\n## ')[0];
  const t = flat(read(WQ));
  const named = ['Win+H', 'Dictation', 'microphone'].filter((s) => t.includes(s));
  assert.ok(named.length > 0, 'the tip names a product');
  for (const s of named) assert.ok(section.includes(s), s);
  assert.ok(section.split('\n- ').length - 1 >= named.length, 'a bullet for each');
  assert.equal((section.match(/\(read \d{4}-\d{2}-\d{2}, \[source\]\(https:/g) || []).length, section.split('\n- ').length - 1);
  has(section, ['On Windows 10, the same keys with a text field selected open the dictation toolbar.']);
  // Each product's fact has its own vendor's page, and the page is in the front matter's list.
  const refs = read('docs/facts.md').split('\n---\n')[0];
  for (const [start, host] of [['- Windows:', 'https://support.microsoft.com/'], ['- Mac:', 'https://support.apple.com/'], ['- The Claude app on a phone', 'https://support.claude.com/']]) {
    const bullet = section.split('\n').filter((l) => l.startsWith(start));
    assert.equal(bullet.length, 1, start);
    const urls = [...bullet[0].matchAll(/\[source\]\(([^)]+)\)/g)].map((m) => m[1]);
    assert.ok(urls.length > 0 && urls.every((u) => u.startsWith(host) && refs.includes(`\n  - ${u}\n`)), `${start} ${urls}`);
  }
});
test('START-HERE says what phase 2 reads now', () => {
  has(read('START-HERE.md'), ['the rules for questions about your work, the catalog\'s index, the modules\' questions and the choices template']);
});
test('one question per message and the crisp-answer rule stand', () => {
  assert.match(flat(read(`${D}/SKILL.md`)), /One question per message\..*two crisp answers in a row, go deeper; unsure twice, offer a default and move on/);
});
