import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { splitFrontmatter } from '../frontmatter.mjs';
// Both paths a beginner reads first say what stays out.
test('the web path says what to leave out, like copy and paste does', () => {
  const t = flat(read('START-HERE.md').split('## If you only use claude.ai\n')[1].split('\n## ')[0]);
  has(t, ['Put in no passwords, no account numbers, and nothing your company or school does not let out.']);
});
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
const section = (t, h) => { const parts = t.split(`\n## ${h}\n`); assert.equal(parts.length, 2, `"${h}" stands once`); return parts[1].split('\n## ')[0]; };
const RELEASE = 'Check that your copy is the release';
test('the web path, copy and paste, and no-code wins come before What it fixes, once each and in order', () => {
  const t = read('START-HERE.md');
  for (const h of ['If you only use claude.ai', 'If you copy and paste between a chat and your editor', 'First wins without code', RELEASE]) section(t, h);
  inOrder(t, ['**What you leave with.**', '\n## If you only use claude.ai\n', '\n### Domains on claude.ai\n', '\n## If you copy and paste between a chat and your editor\n', '\n## First wins without code\n', '\n## What it fixes\n', '\n## Your first session\n', `\n## ${RELEASE}\n`, '\n## When the kit changes\n']);
  assert.equal(t.split('\n### Domains on claude.ai\n').length, 2);
});
test('the web path is a complete first rung, with its limits, in steps a beginner can follow', () => {
  const s = flat(section(read('START-HERE.md'), 'If you only use claude.ai'));
  has(s, [
    'A free claude.ai account is enough to start, and nothing is installed', 'the free plan has no Claude Code and at most five Projects',
    '[templates/claude-ai/PROJECT-INSTRUCTIONS.md](templates/claude-ai/PROJECT-INSTRUCTIONS.md)', '<two lines about you>', 'It worked when the answer names the note and its first step.',
    'On claude.ai, choose Projects, then "+ New Project".', 'Copy this text, write your own words wherever it has `<...>`, then paste it under "Set project instructions" and choose "Save instructions":',
    'Chat inside the Project. When you stop, say "handoff": Claude writes the note.', 'save it as plain text, not as a Word document, in a file named `handoff-`, the date and `.md`', 'Then add that file to the Project knowledge, with the "+" button on the right side of the Project\'s page.',
    'Next day, start a new chat in the Project and ask "where did we stop?".',
    'The kit\'s trials have not tried this path in a browser ([docs/trials.md](docs/trials.md)).',
    'a skill you upload on claude.ai has not been scanned',
    'clone it as in [Your first session](#your-first-session), step 1,',
    // The moved part, sentence by sentence where one carries a step or a limit.
    'What carries over: modules 01, 02, 03 and 07 as practices', 'What does not: the git hooks, subagents', 'So does vetting a skill:', 'and ask Claude to follow `drill-to-adopt`', 'so answer no when the drill asks to look around your setup folder',
    '1. Pick the domains that fit your work.', '2. In the kit folder, on a computer with Node.js, build each one\'s zip: `node tools/upload-bundle.mjs <domain-id> --out <a folder of your choice>`.', '3. Upload each zip as a skill,', 'scan it first if you can ([SkillSpector](cards/skillspector.md))',
  ]);
  // Each word is explained before the steps use it.
  inOrder(s, ['A Project is a folder for chats on one subject', 'Those files are the Project knowledge', 'A handoff note is a short text from the end of one chat', '1. On claude.ai, choose Projects']);
  // The text to copy is the template's own, line for line, with the prompts in plain words.
  const template = read('templates/claude-ai/PROJECT-INSTRUCTIONS.md').split('\n---\n')[1];
  const lead = (x) => flat(x.replace(/[`*]/g, '').replace(/<[^>]*>/g, '<>')).trim();
  for (const l of template.split('\n').map(lead).filter(Boolean)) assert.ok(lead(s).includes(l), `the template says: ${l}`);
});
test('copy and paste: nothing installed, two files, and what stays out of them', () => {
  const s = flat(section(read('START-HERE.md'), 'If you copy and paste between a chat and your editor'));
  inOrder(s, ['Nothing is installed. It works in any chat', '1. Make one text file, `about-me.md`:', '2. Start each new chat by pasting that file', '3. When you stop, ask: "Write a handoff note: Done, Decided, Open, Next session starts with."', 'Save the answer beside the first file, in the same way', '4. Next day, in a new chat, paste both', 'that is Claude Code. It needs a paid plan or the API', '[Prepare](#prepare)', 'then say "Start with a context check-up"']);
  has(s, ['such as Notepad on Windows or TextEdit on a Mac', 'Save it as plain text, not as a Word document; the ending of its name does not matter here.', 'A handoff note says where you stopped.', 'then your question and the piece of text or code it is about', 'what Claude must never do', 'no passwords, no account numbers, and nothing your company or school does not let out', 'paste both', 'names the first step in your note']);
});
test('first wins without code: four, each naming one item that exists', () => {
  const s = section(read('START-HERE.md'), 'First wins without code');
  const items = [...s.matchAll(/^- \*\*[^*]+\*\* .*?\]\((cards\/[a-z-]+\.md)\)/gm)].map((m) => m[1]);
  assert.deepEqual(items, ['cards/claude-ai-project.md', 'cards/front-door.md', 'cards/handoff.md', 'cards/decision-log.md'], 'the study plan, the newsletter, the move, the paperwork');
  for (const f of items) assert.ok(existsSync(path.join(KIT, f)), f);
  for (const l of s.split('\n').filter((x) => x.startsWith('- '))) assert.equal(l.split('](').length - 1, 1, 'one item a line');
  has(flat(s), ['Each can be done in Claude Code, where its card\'s commands run, or as text in a Project on claude.ai ([the steps are above](#if-you-only-use-claudeai)): there, write the same file as plain text and add it to the Project knowledge.', 'Account numbers, passwords and other people\'s private details stay out of it.']);
});
test('the signature check stays whole, in its own section, and step 1 only links to it', () => {
  const t = read('START-HERE.md');
  const s = section(t, RELEASE);
  has(flat(s), [
    'gpg --import', 'Invoke-RestMethod https://github.com/Richicinschi.gpg', 'git verify-commit HEAD', 'Total number processed: 3',
    '991E 1809 86B7 7CE9 9299 3AEB 2E92 6BA8 8C6D 6423', 'character for character', 'only this one signs the kit',
    'Another fingerprint, or no signature, means your copy is not the release: clone it again with the command in [Your first session](#your-first-session), step 1, before going on.',
    'The check counts only in a clone you made yourself that way:',
    'a copy you received any other way (a zip, a folder someone shared) is cloned again, not checked',
    'If `git config --get gpg.program` prints a program in your own clone',
    '$gpg = Join-Path (Split-Path (Split-Path (Split-Path (git --exec-path)))) \'usr\\bin\\gpg.exe\'', 'Primary key fingerprint: 991E 1809 86B7 7CE9 9299 3AEB 2E92 6BA8 8C6D 6423',
    'A clone of a release tag is checked as SECURITY.md says, and so are `[expired]` after 2027-05-20, `BAD signature` and a revoked key.',
  ]);
  assert.ok(!/^ {3}/m.test(s), 'the indent of step 1 is taken off');
  const rest = t.replace(s, '');
  assert.ok(!/gpg --import|Invoke-RestMethod/.test(rest), 'the commands stand only in the section');
  const step1 = section(t, 'Your first session').split('\n2. ')[0];
  has(step1, ['[Check that your copy is the release](#check-that-your-copy-is-the-release)', 'git clone https://github.com/Richicinschi/studio-os.git', 'Expected: a new folder, `studio-os`, inside the folder you were in.']);
  assert.ok(!/with the command above|as in step 1 on any/.test(t));
});
test('every pointer to the check names its section', () => {
  has(flat(read('SECURITY.md')), ['It means something only in a clone you made yourself with `git clone` from the public repository\'s address (START-HERE.md, "Your first session", step 1)']);
  for (const f of ['README.md', 'SECURITY.md', 'cards/setup-check.md']) assert.ok(read(f).includes('START-HERE.md#check-that-your-copy-is-the-release'), f);
  for (const f of ['START-HERE.md', 'templates/adoption/handover.md', `${D}/modes/update.md`, 'cards/setup-check.md']) has(flat(read(f)), [RELEASE]);
  for (const f of ['README.md', 'START-HERE.md', 'SECURITY.md', 'cards/setup-check.md', 'templates/adoption/handover.md', `${D}/modes/update.md`]) {
    assert.ok(!/step 1,? (says|shows)|step 1 says|as step 1 of|step 1\. An update/.test(flat(read(f))), `${f} still sends to step 1`);
  }
});
test('every anchor on the entry pages reaches a heading', () => {
  const slug = (h) => h.trim().toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, '').replace(/\s/g, '-');
  const heads = (f) => new Set([...read(f).replace(/```[\s\S]*?```/g, '').matchAll(/^#{1,6} (.+)$/gm)].map((m) => slug(m[1])));
  const bad = [];
  for (const f of ['README.md', 'START-HERE.md', 'SECURITY.md', 'cards/setup-check.md']) for (const m of read(f).replace(/```[\s\S]*?```/g, '').matchAll(/\]\(((?:\.\.\/)?(?:[A-Z-]+\.md)?)#([^)]+)\)/g)) {
    if (!heads(m[1] ? m[1].replace('../', '') : f).has(m[2])) bad.push(`${f}: ${m[0]}`);
  }
  assert.deepEqual(bad, []);
});
test('START-HERE names the two new sentences, and phase 2 proposes a first win with no code for the general profile', () => {
  const step4 = flat(section(read('START-HERE.md'), 'Your first session')).split('4. **Say "Start the adoption."**')[1].split('5. **Before you answer')[0];
  has(flat(read('START-HERE.md')), ['[Check that your copy is the release](#check-that-your-copy-is-the-release) says what a pass shows), read the top of `CHANGELOG.md`']);
  has(step4, ['That question tells you the drill is running.', 'Steps 5 to 10 are for "Start the adoption", the guided adoption.', 'Claude says in one message what it does, asks about your company\'s or school\'s rules, then your work, and ends with one front door, the file it reads first.', 'it asks the same first question, and then shows same, partly or missing for each practice.', '"Start with a context check-up"', '"Compare my setup with the kit"', '"Start with continuity"']);
  assert.ok(!/full adoption/i.test(flat(read('START-HERE.md'))), 'one name for it: guided adoption');
  has(flat(read(`${D}/phases/2-decide.md`).split('### The feature menu (one question)')[1].split('\n### ')[0]), ['**General profile, no code.** When the confirmed profile is general, propose a first win that needs no code: the front door for one part of their life, the handoff note, and on claude.ai the Project (its card\'s light size).']);
});
