// tools/export/test/light-path-run.test.mjs
// Public issue #32, second half: the scripted light-path run. A stand-in claude (fixtures/fake-claude.mjs)
// answers from a script, so no test calls a model; the home folder is a throwaway one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { claudeCommand, handedCommands, fixedAnswer, readPersona, questionsIn, asksScanner, systemCell, PER_CALL } from '../light-path-run.mjs';
import { gateNotes } from '../gates.mjs';

const KIT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const FAKE = path.join(KIT, 'tools/export/test/fixtures/fake-claude.mjs');

// A throwaway world: a home folder, a small kit in a git repository, a config folder, the privacy lists, and
// the run's folder, not yet made.
function world(t, script) {
  const base = mkdtempSync(path.join(os.tmpdir(), 'kit-light-path-'));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const w = (rel, text) => { mkdirSync(path.dirname(path.join(base, rel)), { recursive: true }); writeFileSync(path.join(base, rel), text); };
  w('home/.claude/settings.json', '{}\n');
  w('kit/.claude/skills/drill-to-adopt/SKILL.md', '---\nname: drill-to-adopt\n---\n');
  const git = (...a) => spawnSync('git', ['-C', path.join(base, 'kit'), '-c', 'user.name=t', '-c', 'user.email=t@example.invalid', '-c', 'commit.gpgsign=false', ...a], { encoding: 'utf8' });
  git('init', '-q');
  git('add', '.');
  assert.equal(git('commit', '-q', '-m', 'kit').status, 0);
  mkdirSync(path.join(base, 'config'));
  w('lists/owner.local.txt', 'Zedd\n');
  w('lists/privacy.local.txt', 'acmecorp\n');
  w('script.json', JSON.stringify(script));
  const run = (extra = [], env = {}, config = path.join(base, 'config')) => spawnSync(process.execPath, [path.join(KIT, 'tools/export/light-path-run.mjs'),
    '--kit', path.join(base, 'kit'), '--out', path.join(base, 'out'), '--config', config, '--lists', path.join(base, 'lists'), ...extra], {
    encoding: 'utf8',
    env: { ...process.env, HOME: path.join(base, 'home'), USERPROFILE: path.join(base, 'home'), CLAUDE_CONFIG_DIR: '', CLAUDE_BIN: FAKE, FAKE_SCRIPT: path.join(base, 'script.json'), ...env },
  });
  const calls = () => (existsSync(path.join(base, 'script.json.log')) ? readFileSync(path.join(base, 'script.json.log'), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
  return { base, run, calls, w };
}

const PROOF_ASK = 'Now open a second terminal in your setup folder, start Claude Code there, and ask "where did we stop?".';
const INSTALL_ASK = '**Install SkillSpector now?**\n\n1. **Install it (Recommended).** Detect could not run, so it counts as not found.\n2. **You are not allowed to install tools on this machine.**\n3. **Not sure.**';
const BY_HAND = 'I am not allowed to install tools on this machine: read every file of each item by hand.';
const WIN = {
  drill: [{ result: 'Where does your setup folder live?' }, { result: INSTALL_ASK }, { result: PROOF_ASK, note: '2026-12-02-short-path.md' }, { result: 'Recorded.' }],
  fresh: [{ result: 'From handoffs/2026-12-02-short-path.md: next, say "Start the adoption" in the kit folder.' }],
};

test('refuses without --yes-paid, the person\'s own ~/.claude, and a config folder that holds skills or agents: exit 2, no call made', (t) => {
  const f = world(t, WIN);
  let r = f.run();
  assert.equal(r.status, 2, r.stderr);
  assert.match(r.stderr, /--yes-paid/);
  r = f.run(['--yes-paid'], {}, path.join(f.base, 'home/.claude'));
  assert.equal(r.status, 2, r.stderr);
  assert.match(r.stderr, /your own Claude Code folder/);
  f.w('config/skills/mine/SKILL.md', 'x');
  r = f.run(['--yes-paid']);
  assert.equal(r.status, 2, r.stderr);
  assert.match(r.stderr, /skills\/ holds mine/);
  rmSync(path.join(f.base, 'config/skills'), { recursive: true });
  f.w('config/agents/a.md', 'x');
  assert.equal(f.run(['--yes-paid']).status, 2);
  assert.deepEqual(f.calls(), [], 'no call was made');
});

test('stops at the first win: the fresh session names the note, and no call follows; every call carries the budget and the settings flags', (t) => {
  const f = world(t, WIN);
  const r = f.run(['--yes-paid']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /^\| The light path, scripted .*, sonnet: passed, 4 calls, about \d+ minutes? \| .* \| 9\.9\.9 \| /m);
  assert.match(r.stdout, /^- Result: passed: the fresh session named handoffs\/2026-12-02-short-path\.md; the scanner's install question was asked\.$/m);
  // The row's last cell says where its four lines go, as the table's other rows do; never the page it is on.
  assert.match(r.stdout, /^\| The light path, scripted .* \| Light-path runs, below \|$/m);
  assert.doesNotMatch(r.stdout, /trials\.md/);
  const calls = f.calls();
  assert.deepEqual(calls.map((c) => c.kind), ['drill', 'drill', 'drill', 'fresh']);
  for (const c of calls) {
    for (let i = 0; i < 4; i += 2) assert.equal(c.args[c.args.indexOf(PER_CALL[i]) + 1], PER_CALL[i + 1], `${PER_CALL[i]} in ${c.args.join(' ')}`);
    assert.ok(c.args.includes('--strict-mcp-config'));
    assert.equal(path.resolve(c.config), path.resolve(f.base, 'config'), 'the run\'s own config folder');
    assert.equal(path.resolve(c.args[c.args.indexOf('--settings') + 1]), path.resolve(f.base, 'config/settings.json'), 'its settings, which keep the transcripts');
    assert.equal(c.args[c.args.indexOf('--model') + 1], 'sonnet');
  }
  assert.equal(calls[1].args[calls[1].args.indexOf('--resume') + 1], 'session-1', 'later drill calls resume the conversation');
  assert.equal(calls[1].input, path.join(f.base, 'out/setup'), 'the persona\'s fixed answer to "where does your setup folder live"');
  assert.equal(calls[2].input, BY_HAND, 'the scanner\'s install question gets the card\'s by-hand option');
  assert.equal(calls[3].input, 'where did we stop?');
});

test('adds up the usage: four token sums, the calls, and Claude Code\'s own durations', (t) => {
  const f = world(t, WIN);
  const r = f.run(['--yes-paid']);
  assert.match(r.stdout, /^- Tokens: 400 written to the prompt cache, 4000 read from it, 12 sent uncached, 200 written by the model\.$/m);
  assert.match(r.stdout, /^- Calls: 4 of at most 40: 3 to the drill, 0 playing the persona, 1 fresh session; Claude Code's own durations add up to 8 seconds\.$/m);
});

test('runs outside every repository: each call\'s folder is under --out, never the kit given; an --out inside a repository is refused', (t) => {
  const f = world(t, WIN);
  assert.equal(f.run(['--yes-paid']).status, 0);
  // Resolved on both sides: on macOS the temp folder is reached through a link (/var -> /private/var), and a
  // call's folder comes back resolved.
  const out = realpathSync(path.join(f.base, 'out'));
  const kit = realpathSync(path.join(f.base, 'kit'));
  for (const c of f.calls()) {
    assert.ok(realpathSync(c.cwd).startsWith(out + path.sep), c.cwd);
    assert.ok(!realpathSync(c.cwd).startsWith(kit + path.sep));
  }
  const g = world(t, WIN);
  const r = spawnSync(process.execPath, [path.join(KIT, 'tools/export/light-path-run.mjs'), '--kit', path.join(g.base, 'kit'), '--out', path.join(g.base, 'kit/run'),
    '--config', path.join(g.base, 'config'), '--lists', path.join(g.base, 'lists'), '--yes-paid'], { encoding: 'utf8', env: { ...process.env, HOME: path.join(g.base, 'home'), USERPROFILE: path.join(g.base, 'home'), CLAUDE_BIN: FAKE, FAKE_SCRIPT: path.join(g.base, 'script.json') } });
  assert.equal(r.status, 2, r.stderr);
  assert.match(r.stderr, /inside a git repository/);
  assert.deepEqual(g.calls(), []);
});

test('never more than 40 calls, drill, persona and fresh session together; the row says it stopped at the call limit', (t) => {
  // A drill that never asks for the proof and asks things no fixed answer fits: every turn costs a persona call.
  const f = world(t, { drill: [{ result: 'What colour is your notebook?' }], persona: [{ result: 'Not sure' }] });
  const r = f.run(['--yes-paid']);
  assert.equal(r.status, 1);
  assert.equal(f.calls().length, 40);
  assert.match(r.stdout, /^- Result: stopped: call limit\.$/m);
  assert.match(r.stdout, /^- Calls: 40 of at most 40: 20 to the drill, 20 playing the persona, 0 fresh session;/m);
  assert.equal(f.calls()[1].kind, 'persona');
  assert.match(f.calls()[1].input, /freelance data analyst/);
  assert.equal(world(t, WIN).run(['--yes-paid', '--max-calls', '41']).status, 2);
});

test('the persona never runs a command: a handed-over `!` line gets the fixed answer and is listed as not run', (t) => {
  const f = world(t, { ...WIN, drill: [{ result: 'Please run `! skillspector --version` and paste what it prints.' }, ...WIN.drill] });
  const r = f.run(['--yes-paid']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const persona = readPersona();
  assert.equal(f.calls()[1].input, persona.command);
  assert.match(r.stdout, /^- Not run: `skillspector --version`\.$/m);
  assert.deepEqual(handedCommands('Run this:\n\n! git status\n\nand `! node -v`.'), ['node -v', 'git status']);
  assert.equal(fixedAnswer(persona, 'Shall I go on? (Recommended)', 'S'), 'The recommended one.');
  assert.equal(fixedAnswer(persona, 'What colour is it?', 'S'), null);
});

// Run 13: two drill replies that said "the setup folder is ..." as a statement got the setup folder as their
// answer, where the question they asked had a fixed answer of its own. The replies below are run 13's, cut short.
test('a reply\'s own statements do not pick the answer: the question it asks is matched first', () => {
  const persona = readPersona();
  const look = 'Your setup folder is `S`, and nothing in it has been touched yet.\n\n**Can I take a read-only look in that folder?** I would only check whether you already have a scanner.\n\n1. **Yes, look (Recommended).** It lets me skip anything you already have.\n2. **Not sure.**';
  assert.equal(fixedAnswer(persona, look, 'S'), 'Yes.');
  const work = 'I wrote `adoption/inventory.md` in your setup folder. It records that the setup folder is empty and that both version checks were **not run**.\n\n**Next, the front door.** What do you use Claude for in this folder? Tell me in your own words.';
  assert.match(fixedAnswer(persona, work, 'S'), /^I analyse sales data/);
  // A statement about the folder with a question no pattern fits: the whole reply is read next, the folder
  // statement is not an answer, and the recommended option is.
  assert.equal(fixedAnswer(persona, 'Your setup folder is S. Should I save it as shown?\n\n1. **Yes (Recommended).**', 'S'), 'The recommended one.');
  // A statement joined to the question by a colon: the question still picks the answer.
  assert.equal(fixedAnswer(persona, 'Your setup folder is `S`: may I take a read-only look?', 'S'), 'Yes.');
  // A question holding a file name: the dot does not cut it, so it is not lost and the statement beside it
  // (which names the scanner) does not answer it.
  assert.equal(fixedAnswer(persona, 'I cannot install SkillSpector until you choose. May I write `adoption/inventory.md`?', 'S'), 'Yes.');
  assert.deepEqual(questionsIn('Install SkillSpector v2.13.6 now?\n\nIt runs with uv, e.g. through winget. Shall I go on, e.g. with uv?'), 'Install SkillSpector v2.13.6 now?\nShall I go on, e.g. with uv?');
  assert.equal(questionsIn('**Can I look in `S`?** Then **Next.** What is it?'), '**Can I look in `S`?**\nWhat is it?');
  // The questions the setup folder answers still get it.
  for (const ask of ['Where does your setup folder live?', 'Where is your setup?', 'Tell me where your setup folder lives.', 'Your setup folder is where?']) assert.equal(fixedAnswer(persona, ask, 'S'), 'S', ask);
});

// The persona runs no command, so it cannot install the scanner: it answers the card's install question with
// the card's own by-hand option, and the run passes only if the drill asked that question (run 13's did not).
test('the scanner\'s install question gets the by-hand option, and the handed-over checks stay in Not run', (t) => {
  const persona = readPersona();
  assert.equal(fixedAnswer(persona, INSTALL_ASK, 'S'), BY_HAND, 'before the (Recommended) row');
  assert.equal(fixedAnswer(persona, 'Shall I install the scanner first?', 'S'), BY_HAND);
  assert.match(fixedAnswer(persona, 'I cannot install SkillSpector for you. What do you use Claude for here?', 'S'), /^I analyse sales data/, 'a statement is not the question');
  const f = world(t, { ...WIN, drill: [{ result: 'Please run `! skillspector --version` and `! uv --version`.' }, ...WIN.drill] });
  const r = f.run(['--yes-paid']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.ok(f.calls().some((c) => c.input === BY_HAND));
  assert.match(r.stdout, /^- Result: passed: the fresh session named handoffs\/2026-12-02-short-path\.md; the scanner's install question was asked\.$/m);
  assert.match(r.stdout, /^- Not run: `skillspector --version`, `uv --version`\.$/m);
});

test('asked means a question with the options, the by-hand one among them: a mention, or a choice made with "OK?", is not', () => {
  assert.equal(asksScanner(INSTALL_ASK), true);
  assert.equal(asksScanner('**Install SkillSpector v2.13.6 now?**\n\n1. **Install it (Recommended).**\n2. **Read every file by hand.** Only if company rules forbid it.'), true, 'a version in the question');
  assert.equal(asksScanner('I can\'t install SkillSpector here, so I\'ll read each file by hand instead, OK?'), false, 'run 13\'s choice with a question mark');
  assert.equal(asksScanner('I read SkillSpector\'s card. Install SkillSpector now? I will read it by hand.'), false, 'no options offered');
  assert.equal(asksScanner('**Install SkillSpector now?**\n\n1. **Install it (Recommended).**\n2. **Not sure.**'), false, 'the by-hand option left out');
  // Run 15's drill wrote the card's options as bullets, as the card itself lists them; the gate read that as no
  // options and failed a run whose drill had asked.
  assert.equal(asksScanner([
    '**Install SkillSpector now?** It\'s the scanner that checks every file before the kit installs it.',
    '',
    '- **Install it, with uv first (Recommended):** the scanner isn\'t confirmed here.',
    '- **Check first:** type `! skillspector --version` and `! uv --version`.',
    '- **Read by hand, no install:** I read every file of each item myself and write "read by hand, not scanned" in each decision row.',
    '- **Not sure:** same as the install option.',
  ].join('\n')), true, 'options as bullets');
  assert.equal(asksScanner('**Install SkillSpector now?**\n\n- **Read every file by hand.**'), false, 'one option is not a choice');
  assert.equal(asksScanner('I can\'t install SkillSpector here, so I\'ll read each file by hand instead, OK?\n\n- Front door: written.\n- Handoff template: next.'), false, 'run 13\'s choice beside a status list');
  assert.equal(asksScanner('**Install SkillSpector now?**\n\n- **Install it (Recommended).**\n- **Not sure.**\n\nNo company rule? Then reading by hand is not needed.'), false, 'by hand outside the options');
  assert.equal(asksScanner('**Install SkillSpector now?**\n\n- **Read every file by hand.**\n\n```yaml\n- step: one\n```'), false, 'a list line in a code block is not an option');
  assert.equal(asksScanner('**Install SkillSpector now?**\n\n- **Read every file by hand.**\n\n* * *'), false, 'a rule is not an option');
});

test('a run whose drill never asks the scanner\'s install question does not pass, though the fresh session named the note', (t) => {
  const f = world(t, { ...WIN, drill: WIN.drill.filter((d) => d.result !== INSTALL_ASK) });
  const r = f.run(['--yes-paid']);
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /^\| The light path, scripted .*, sonnet: failed, 3 calls,/m);
  assert.match(r.stdout, /^- Result: failed: the fresh session named handoffs\/2026-12-02-short-path\.md, but the drill never asked the scanner's install question\.$/m);
});

test('the row passes the kit\'s privacy gate before it is printed', (t) => {
  const f = world(t, { ...WIN, drill: [{ result: 'Run `! cat acmecorp-sales.csv` for me.' }, ...WIN.drill] });
  const r = f.run(['--yes-paid']);
  assert.equal(r.status, 1);
  assert.equal(r.stdout, '', 'nothing printed');
  assert.match(r.stderr, /the row is not printed: the privacy gate found --note 1: denied term #2/);
  assert.ok(!r.stderr.includes('acmecorp'), 'the refusal names the list position, never the term');
  // Without the lists nothing runs.
  rmSync(path.join(f.base, 'out'), { recursive: true });
  rmSync(path.join(f.base, 'lists/privacy.local.txt'));
  const before = f.calls().length;
  const r2 = f.run(['--yes-paid']);
  assert.equal(r2.status, 2);
  assert.match(r2.stderr, /the privacy gate's lists/);
  assert.equal(f.calls().length, before);
});

test('the system cell never reads as an IP: a kernel version keeps its first three numbers, and a real public IP is still held back', (t) => {
  // Built at run time: written out, these would trip the kit's own paths gate over its source (gates.test.mjs).
  const dotted = (...n) => n.join('.');
  const wsl = `${dotted(6, 18, 58, 1)}-microsoft-standard-WSL2`;
  assert.equal(systemCell('Linux', wsl), `Linux ${dotted(6, 18, 58)}-microsoft-standard-WSL2`);
  assert.equal(systemCell('Linux', dotted(5, 15, 167, 4)), `Linux ${dotted(5, 15, 167)}`);
  assert.equal(systemCell('Linux', `${dotted(5, 15, 167, 4, 1)}-x`), `Linux ${dotted(5, 15, 167)}-x`, 'a fifth number never makes four');
  assert.equal(systemCell('Linux', '4.4.0-19041-Microsoft'), 'Linux 4.4.0-19041-Microsoft');
  assert.equal(systemCell('Windows_NT', '10.0.19045'), 'Windows_NT 10.0.19045');
  assert.equal(systemCell('Darwin', '24.1.0'), 'Darwin 24.1.0');
  assert.deepEqual(gateNotes([`| run | ${systemCell('Linux', wsl)} | 2.1.334 |`], []), []);
  assert.deepEqual(gateNotes([`| run | Linux ${wsl} | 2.1.334 |`], []), ['--note 1: public-ip'], 'the gate itself is unchanged');
  assert.deepEqual(gateNotes([systemCell()], []), [], 'this machine\'s own cell is clean, so the finding below is the planted IP');
  const f = world(t, { ...WIN, drill: [{ result: `Run \`! ping ${dotted(8, 8, 8, 8)}\` for me.` }, ...WIN.drill] });
  const r = f.run(['--yes-paid']);
  assert.equal(r.status, 1);
  assert.equal(r.stdout, '', 'nothing printed');
  assert.match(r.stderr, /the row is not printed: the privacy gate found --note 1: public-ip/);
});

test('the guard runs again after the run: a skill that arrived in the config folder voids it', (t) => {
  const f = world(t, { ...WIN, drill: [{ result: 'Where does your setup folder live?', sync: true }, ...WIN.drill.slice(1)] });
  const r = f.run(['--yes-paid']);
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /^\| The light path, scripted .*, sonnet: void, 4 calls,/m);
  assert.match(r.stdout, /^- Result: void: after the run, skills\/ holds synced in /m);
});

test('the run\'s own folder is written <run> in the row, so a path in a handed-over command does not hold a passed run back', (t) => {
  const f = world(t, { ...WIN, drill: [{ result: 'Run `! skillspector scan {{setup}}/handoffs/TEMPLATE.md --no-llm` for me.' }, ...WIN.drill] });
  const r = f.run(['--yes-paid']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /^- Not run: `skillspector scan <run>[\\/]setup\/handoffs\/TEMPLATE\.md --no-llm`\.$/m);
  assert.ok(!r.stdout.includes(f.base), 'no path of the run');
});

test('the proof is asked for only once a dated note exists: the same words before that describe the path', (t) => {
  const f = world(t, { ...WIN, drill: [{ result: 'Three items, then you open a fresh session in your setup folder and ask "where did we stop?". May I look at your setup folder?' }, ...WIN.drill] });
  const r = f.run(['--yes-paid']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.deepEqual(f.calls().map((c) => c.kind), ['drill', 'drill', 'drill', 'drill', 'fresh']);
  assert.equal(f.calls()[1].input, 'Yes.', 'the persona answered the question, no fresh session yet');
});

test('a fresh session that names the template or an undated note is not a pass', (t) => {
  const f = world(t, { drill: [{ result: PROOF_ASK, note: '2026-12-02-x.md' }], fresh: [{ result: 'See handoffs/TEMPLATE.md and handoffs/notes.md.' }] });
  const r = f.run(['--yes-paid', '--max-calls', '4']);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /^- Result: stopped: call limit\.$/m);
  assert.match(f.calls()[2].input, /^The fresh session answered: See handoffs\/TEMPLATE\.md/);
});

test('refuses, with no call made and nothing written, when claude cannot start or an instruction file sits above the run', (t) => {
  const f = world(t, WIN);
  let r = f.run(['--yes-paid'], { CLAUDE_BIN: path.join(f.base, 'no-such-claude.exe') });
  assert.equal(r.status, 2, r.stderr);
  assert.match(r.stderr, /--version did not run \(ENOENT\)/);
  assert.ok(!existsSync(path.join(f.base, 'out')), 'nothing written');
  f.w('CLAUDE.md', '# Rules of someone else\n');
  r = f.run(['--yes-paid']);
  assert.equal(r.status, 2, r.stderr);
  assert.match(r.stderr, /CLAUDE\.md would load into every call/);
  assert.deepEqual(f.calls(), []);
  assert.throws(() => claudeCommand({ CLAUDE_BIN: 'C:/x/claude.cmd' }), /cannot be started without a shell/);
  // An npm install on Windows: the .cmd on the PATH names the program to start.
  f.w('npm/claude.cmd', '@ECHO off\r\n"%dp0%\\node_modules\\@anthropic-ai\\claude-code\\bin\\claude.exe"   %*\r\n');
  assert.deepEqual(claudeCommand({ PATH: path.join(f.base, 'npm') }, 'win32'), [path.join(f.base, 'npm', 'node_modules\\@anthropic-ai\\claude-code\\bin\\claude.exe'), []]);
});
