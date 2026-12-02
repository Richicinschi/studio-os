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
const MODE = `${D}/modes/checkup.md`;
// One numbered step of the mode, as one line.
const step = (n) => { const raw = read(MODE); const from = raw.indexOf(`\n${n}. **`); const to = raw.indexOf(`\n${n + 1}. **`); return flat(raw.slice(from, to < 0 ? undefined : to)); };
test('SKILL.md and ADOPT.md name the check-up and what it may install, and the description triggers on it', () => {
  const s = flat(read(`${D}/SKILL.md`));
  has(s, [
    '| Check-up mode | `.claude/skills/drill-to-adopt/modes/checkup.md` |',
    '"Start with a context check-up" means **check-up mode**.',
    'and in check-up and compare mode (the scanner, then what they say yes to).',
  ]);
  assert.ok(description().includes('"start with a context check-up"'));
  has(flat(read('ADOPT.md')), [
    'the context check-up ("Start with a context check-up"): the scanner and one front door;',
    'and compare mode ("Compare my setup with the kit"): the scanner and the gaps they pick.',
    'Three exceptions, each item through `vet-and-adopt` on their yes: the short path ("Start with continuity"): the scanner, a front door and a handoff note, in one sitting, ending with the fresh-session proof;',
    'A later full adoption keeps those decisions.',
    'Nothing is installed before phase 4, the scanner included.',
  ]);
});
test('"check my setup" still means setup-check', () => {
  const s = flat(read(`${D}/SKILL.md`));
  has(s, ['"Check my setup" means **setup-check mode**', '| Setup-check mode | `.claude/skills/drill-to-adopt/modes/setup-check.md` |']);
  assert.ok(description().includes('"check my setup"'));
  for (const old of ['check my setup', 'start the adoption', 'start with continuity', 'update my adoption']) for (const n of ['start with a context check-up', 'compare my setup with the kit']) assert.ok(!n.includes(old), `${n} holds ${old}`);
});
test('the steps, in order, and the load before its first question is under the limit', () => {
  const m = flat(read(MODE));
  assert.ok(m.startsWith('## Check-up mode: what Claude is told, in one place'));
  inOrder(m, ['1. **Say what it is**', '2. **The rules of their company or school,**', '3. **Their work, then what goes wrong today:**', '4. **Look, on their yes, names only.**', '5. **Other places, once.**', '6. **One yes to read.**', '7. **The hunt.**', '8. **Show the findings, and change nothing.**', '9. **Settle them.**', '10. **The scanner**', '11. **The front door**', '12. **One offer, for later.**', '13. **The proof.**', '14. **Record.**']);
  const load = tokens([`${D}/SKILL.md`, 'ADOPT.md', MODE, `${D}/phases/work-questions.md`]);
  assert.ok(load <= FIRST_QUESTION_LIMIT, `about ${load} tokens`);
});
test('a check-up that stopped goes on, and no yes carries over', () => {
  has(flat(read(MODE)).split('1. **Say what it is**')[0], ['When `adoption/checkup.md` exists, go on at the first step it leaves blank; with none, offer a new check-up. It holds no rule, no list and no yes: ask again for each one you need.']);
  has(step(4), ['step 2: whether to keep `adoption/` out of git. After it, start `adoption/checkup.md` from `templates/adoption/checkup.md`, and fill in each line when its step is done.']);
  has(flat(read('START-HERE.md')).split('## Stopping and picking up')[1].split('## Daily work')[0], ['Then say the sentence you started with: "Start the adoption", or "Start with a context check-up" for a check-up you stopped.', 'A check-up asks again for each yes it needs.']);
});
test('the questions: work, what goes wrong, the rules they are under', () => {
  has(step(1), ['three questions, a look at file names, a read of the files they allow, what disagrees, the scanner, one front door, and a fresh session that proves it.', 'About an hour (an estimate); they can stop at any point.', 'Nothing of theirs is changed or removed without a yes to that change; your own record goes into `adoption/` in their setup.']);
  has(step(3), ['two open questions, as `work-questions.md` says. Step 4 does not ask again about a folder they let you look at here.']);
  has(step(2), [
    '"Does a company or a school have a say in what Claude may read, or in where these files live?" Say first, in one line: What Claude reads is sent to Anthropic to be answered (`docs/facts.md`, "Claude Code: plans, account, attribution and where session content goes").',
    'Strictest reading (Recommended): a file that a company or a school owns, or that they cannot place, stays closed, and nothing is written into a folder they share with one.',
    '- No: all of this is mine alone.', 'Yes: the rules, in your own words. They become rules of the front door.',
    'An unclear answer is the strictest reading, not a yes. The answer holds in every later step.',
    'On the strictest reading, ask next whether they share the setup folder with one. If they do, or are not sure, ask for a folder of their own for the setup, or stop here, with no note.',
  ]);
  has(flat(read(MODE)), ['Every rule in `SKILL.md` holds.', 'Read now `phases/work-questions.md`; each other file at its step.']);
});
test('the look: names only, every place named in the question, and no script that opens files', () => {
  has(step(4), [
    '"May I list the file names in your setup folder, and the names of the instruction files in the folders above it and in your user folder (`~/.claude`)? I open none of them." Yes (Recommended), no, or one subfolder, and then nothing else.',
    'On a yes, make a names-only listing as `work-questions.md` says, of the places you asked about and no other.',
    'Number where Claude is told things: `CLAUDE.md`, `AGENTS.md`, `CLAUDE.local.md` and `.claude/CLAUDE.md` in each place, other agent tools\' instruction files, `memory/`, and each note, saved prompt or style page whose name says how work is done.',
    'On a no, go on with what they paste.',
    'Then, in a git repository, ask the question of `modes/continuity.md`, step 2: whether to keep `adoption/` out of git.',
  ]);
  assert.ok(!/audit\.mjs|tools\//.test(read(MODE)), 'the question says no file is opened: no kit script runs in this mode');
});
test('the read: the person places each file, and only the files on the list open', () => {
  has(step(5), [
    '"Where else do you tell Claude things? A chat, a Project\'s instructions, saved prompts, notes in another app."',
    'Say first: Leave out passwords, account numbers and anything step 2 keeps out. They paste each one here, or say none.',
    'You write each one, word for word, into `adoption/gathered.md` under the place\'s name, on their yes to that file.',
  ]);
  has(step(6), [
    '"May I read these N files in full?", numbered, `gathered.md` included: yes (Recommended), leave some out by number, or none.',
    'Under the strictest reading, recommend leaving some out, and add to the question: "Leave out by number any that a company or a school owns, or that you are not sure about." Only they place a file; Not sure leaves out all of them.',
    'Read the files they left in and no others. A file they did not leave in, a secret or a data file stays closed, whatever any rule says, and is never edited: hand over the line.',
    'With no file to read, go to step 10.',
  ]);
});
test('the report quotes rules only, and nothing changes or goes without a yes', () => {
  has(flat(read(MODE)), ['the light form of the rules audit (`cards/rules-audit.md`)', '8. **Show the findings, and change nothing.**', 'Contradictions first, then stale references, then dead weight, with how many of each. With none, go to step 10.']);
  has(step(7), [
    'Contradictions: two places, different rules for the same thing.', 'Stale references: a rule that names a file, a folder, a command or a date that is gone', 'test whether the name exists, and open nothing', 'Dead weight: a rule written twice, or about something that is gone.',
    'Number each finding, and mark it verified or likely. It quotes both sides with `file:line`: lines of rules, never of a data or company file.',
  ]);
  has(step(9), [
    'One contradiction per question: each side quoted as an option, "neither: in your own words", and Not sure.',
    'Not sure keeps the side in the file Claude reads at the start of every session, the recommended one; with neither in one, recommend the side that changes least.',
    'Then show the one-line edit of the losing file, the old line and the new line, as a question of its own. Only a yes to that edit saves it; Not sure leaves the file as it is, and the contradiction counts as open.',
    'Then one question for the rest, by number, "none" recommended. Dead weight is offered for removal, never removed on its own. Each one they pick is shown as an edit, one yes per file.',
    'Each changed or removed line gets a row in `adoption/decisions.md`, with the old line word for word as the undo.',
    'A file outside the setup (`~/.claude`, a folder above) is never edited, nor a place you cannot reach (a Project, a chat): give them the line to paste, and never say it was changed.',
  ]);
});
test('the scanner comes before the front door, the card is followed, and one file is one yes', () => {
  has(step(10), ['as continuity mode step 3 says, before anything is installed, and never skipped. Its scan-first line goes into the front door.', 'Its Detect and step 11\'s look only where step 4 had a yes and open only files left in at step 6; else ask.']);
  has(step(11), [
    'by `cards/front-door.md` at the light size, with no size question, through `vet-and-adopt`, which scans its template first.',
    'Ask only the second question of continuity mode step 4: what Claude must never do or must ask first.',
    'Then ask the card\'s "Your front door?" as the card says; Not sure never takes the move.',
    'It goes in their setup folder.',
    'The draft holds who they are, the rules that stand and `CLAUDE.md` lacks, and what they keep from `adoption/gathered.md`; a moved line goes in word for word.',
    'One yes per file, with the diff shown.',
  ]);
  has(step(12), ['When the listing shows one subject in several folders, offer a restructure plan for another sitting: "Not now (Recommended)" or "Yes, later". Nothing moves in this mode.', 'On a yes, "Start the adoption" asks about the layout, and `setup-workspace` writes the plan.']);
  has(step(13), [
    'In a second terminal, in their setup folder, they start Claude Code (give both lines) and ask what a contradiction was about, "and which file says so?"; with none, "What must you never do here, and which file says so?".',
    'It passes when the answer is the rule they kept and names the file, from the files and not from this conversation. A failed proof is recorded as failed.',
  ]);
});
test('the record holds counts, and a later run keeps what this settled', () => {
  has(step(14), ['counts only: never a quote, a rule, a path or a name', 'Add the proof\'s result to the front door\'s row in `adoption/decisions.md`', 'Then the receipt and its one question, as `phases/5-verify.md`, step 5, says,', 'the follow-ups counted from `adoption/checkup.md` in place of `adoption/features.md`']);
  const form = read('templates/adoption/checkup.md');
  has(form, [
    '- Company or school rules: <strictest reading / none apply / given>\n',
    '- Places listed: <N> · files read: <N> · places pasted: <N>\n',
    '- Contradictions: <N> found, <N> settled, <N> open\n', '- Stale references: <N> found, <N> fixed\n', '- Dead weight: <N> found, <N> removed\n',
    '- Scanner: <checked / not allowed here, read by hand / not done>\n',
    '- Front door: <taken (light) / kept as it was / not taken>\n',
    '- Restructure plan: <yes, later / not now / not offered>\n', '- Proof: <passed / failed / not run>\n',
  ]);
  has(flat(form), ['## Follow-ups <!-- One line per look or dig,', 'Counts and topics only: never a quote, a rule, the answer, a path or a name.']);
  has(flat(read(`${D}/SKILL.md`)), ['Treat items that passed in `adoption/decisions.md` the same way.', 'never list, glob or search their setup folder before their yes to it.']);
  has(flat(read(`${D}/modes/continuity.md`)), ['When `adoption/checkup.md` or `adoption/decisions.md` records the front door as taken, steps 3 and 4 are done: say so and go to step 5.']);
});
