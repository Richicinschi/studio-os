// tools/export/test/plugin-eval.test.mjs
// `claude plugin eval` for two domains, with and without the plugin. It publishes its report to claude.ai unless
// told not to, so the kit reaches it only through plugin-eval.mjs, which checks the whole argument list before
// every call, refuses before it writes anything, and never overwrites a paid run. A fake claude records each call.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runEval, initBare, evalRows, shellProblem, EVAL_ARGS } from '../plugin-eval.mjs';

const KIT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
// The stand-in does what Claude Code 2.1.334 does with each run: a temporary folder claude-eval-XXXX holding
// out/trace.jsonl and the child's own transcripts under config/projects/, named in the result by tracePath.
// Without --keep-temp it removes each folder before it returns, as the real one did in run 14. FAKE_DROP
// names a run (go-no-go/with-2) whose folder it removes all the same; FAKE_NO_JSON writes no result.
const FAKE = [
  "import { appendFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';",
  "import path from 'node:path';",
  'const args = process.argv.slice(2);',
  "appendFileSync(process.env.FAKE_LOG, JSON.stringify({ args, cwd: process.cwd(), config: process.env.CLAUDE_CONFIG_DIR ?? null }) + '\\n');",
  "if (process.env.FAKE_SYNC) mkdirSync(path.join(process.env.CLAUDE_CONFIG_DIR, 'skills', 'synced', 'pdf'), { recursive: true });",
  "const keep = args.includes('--keep-temp');",
  "const runs = (name) => { const arm = (a) => [1, 2].map((n) => {",
  "  const id = `${name}/${a}-${n}`;",
  "  if (process.env.FAKE_EMPTY === id) return { score: 0, error: 'auth', tracePath: '' };",
  "  const root = mkdtempSync(path.join(process.env.FAKE_TMP, process.env.FAKE_ELSEWHERE === id ? 'somewhere-' : 'claude-eval-'));",
  "  mkdirSync(path.join(root, 'out'));",
  "  if (process.env.FAKE_DIR === id) mkdirSync(path.join(root, 'out', 'trace.jsonl')); else writeFileSync(path.join(root, 'out', 'trace.jsonl'), `{\"run\":\"${id}\"}\\n`);",
  "  if (process.env.FAKE_NOPROJ !== id) { mkdirSync(path.join(root, 'config', 'projects', 'cwd'), { recursive: true }); writeFileSync(path.join(root, 'config', 'projects', 'cwd', 's.jsonl'), `{\"session\":\"${id}\"}\\n`); }",
  "  if (!keep || process.env.FAKE_DROP === id) rmSync(root, { recursive: true, force: true });",
  "  return { score: 1, error: null, tracePath: path.join(root, 'out', 'trace.jsonl') }; });",
  "  return { with: arm('with'), [process.env.FAKE_BADARM || 'without']: arm('without') }; };",
  "const j = args.indexOf('--json');",
  "if (j >= 0 && !process.env.FAKE_NO_JSON) writeFileSync(args[j + 1], JSON.stringify({ schemaVersion: 1, costUsd: 1.25, ...(process.env.FAKE_PARTIAL && { partial: true, partialReason: process.env.FAKE_PARTIAL }), cases: [",
  "  { name: 'go-no-go', aggregates: { score: 1, delta: 0.5 }, arms: runs('go-no-go') }, { name: 'one-arm', aggregates: { score: 0.5 }, arms: { with: runs('one-arm').with } }] }));",
  "if (args[0] === 'plugin' && args[2] === 'init') { mkdirSync(path.join('evals', args.at(-1), 'graders'), { recursive: true }); writeFileSync(path.join('evals', args.at(-1), 'prompt.md'), '---\\nmax_turns: 10\\n---\\nPrompt.\\n'); }",
].join('\n');

function setup() {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'kit-eval-'));
  const fake = path.join(dir, 'fake-claude.mjs');
  writeFileSync(fake, FAKE);
  const log = path.join(dir, 'calls.jsonl');
  const config = path.join(dir, 'config');
  mkdirSync(config);
  const out = path.join(dir, 'out');
  const kit = path.join(dir, 'kit');
  const w = (rel, t) => { mkdirSync(path.dirname(path.join(kit, rel)), { recursive: true }); writeFileSync(path.join(kit, rel), t); };
  w('plugins/one-domain/.claude-plugin/plugin.json', '{"name":"one-domain","version":"0.0.0"}\n');
  w('plugins/one-domain/skills/one-domain/SKILL.md', '---\nname: one-domain\ndescription: x\n---\n');
  w('tools/export/evals/one-domain/go-no-go/prompt.md', '---\nmax_turns: 40\n---\nShould I?\n');
  w('tools/export/evals/one-domain/go-no-go/graders/fired.md', '---\ntype: tool_used\ntool: Skill\n---\n');
  process.env.FAKE_LOG = log;
  process.env.FAKE_TMP = path.join(dir, 'tmp');
  mkdirSync(process.env.FAKE_TMP);
  const calls = () => (existsSync(log) ? readFileSync(log, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
  const run = (o = {}) => runEval({ id: 'one-domain', out: s.out, config: s.config, yesPaid: true, kit: s.kit, claude: s.claude, ...o });
  const s = { dir, config, out, kit, claude: [process.execPath, fake], calls, run, done: () => rmSync(dir, { recursive: true, force: true }) };
  return s;
}

test('refuses without --yes-paid, on a config folder with skills, and on a bad id, and makes no call and no folder', () => {
  const s = setup();
  try {
    assert.throws(() => s.run({ yesPaid: false }), /--yes-paid/);
    assert.throws(() => s.run({ id: '../escape' }), /a domain id/);
    mkdirSync(path.join(s.config, 'skills/someone'), { recursive: true });
    writeFileSync(path.join(s.config, 'skills/someone/SKILL.md'), 'x\n');
    assert.throws(() => s.run(), /skills\/ holds/);
    assert.deepEqual(s.calls(), []);
    assert.equal(existsSync(s.out), false);
  } finally { s.done(); }
});

test('every eval call is exactly the list with --no-publish, --max-cost-usd 10 and --runs 2, in the checked config folder', () => {
  const s = setup();
  try {
    s.run();
    const [call] = s.calls();
    const target = path.join(s.out, 'plugin-one-domain');
    assert.deepEqual(call.args, EVAL_ARGS(target, path.join(s.out, 'one-domain.json')));
    for (const [flag, value] of [['--no-publish'], ['--keep-temp'], ['--max-cost-usd', '10'], ['--runs', '2'], ['--ablation', 'with-without'], ['--threshold', '0']]) {
      const i = call.args.indexOf(flag);
      assert.ok(i > 1, `${flag} missing`);
      if (value) assert.equal(call.args[i + 1], value);
    }
    assert.equal(path.resolve(call.config), path.resolve(s.config));
    assert.ok(existsSync(path.join(target, '.claude-plugin/plugin.json')));
    assert.ok(existsSync(path.join(target, 'evals/go-no-go/prompt.md')));
    assert.equal(existsSync(path.join(s.kit, 'plugins/one-domain/evals')), false);
  } finally { s.done(); }
});

test('any other argument list is refused before the call and before any write', () => {
  const s = setup();
  try {
    const base = EVAL_ARGS(path.join(s.out, 'plugin-one-domain'), path.join(s.out, 'one-domain.json'));
    const without = (flag) => base.filter((a, i, all) => a !== flag && all[i - 1] !== flag);
    const lists = [without('--no-publish'), without('--keep-temp'), without('--max-cost-usd'), without('--runs'), [...base, '--publish-report'],
      base.map((a, i) => (base[i - 1] === '--runs' ? '3' : a)), base.map((a, i) => (base[i - 1] === '--max-cost-usd' ? '100' : a)),
      [...base, '--runs', '50'], [...without('--runs'), '--runs=2']];
    for (const args of lists) assert.throws(() => s.run({ args }), /refused before the call/, args.join(' '));
    assert.deepEqual(s.calls(), []);
    assert.equal(existsSync(s.out), false);
  } finally { s.done(); }
});

test('a second run into the same --out is refused, so a paid result is never overwritten', () => {
  const s = setup();
  try {
    s.run();
    const before = readFileSync(path.join(s.out, 'one-domain.json'), 'utf8');
    assert.throws(() => s.run(), /holds an earlier run/);
    assert.equal(s.calls().length, 1);
    assert.equal(readFileSync(path.join(s.out, 'one-domain.json'), 'utf8'), before);
    // A traces folder alone is an earlier run's too: its sessions are never overwritten.
    const other = path.join(s.dir, 'other');
    mkdirSync(path.join(other, 'traces'), { recursive: true });
    assert.throws(() => s.run({ out: other }), /traces holds an earlier run/);
    assert.equal(s.calls().length, 1);
  } finally { s.done(); }
});

// Hard rule 17 of the kit's maintainer: every session is kept. The eval removes each run's folder, trace
// included, unless --keep-temp; the script copies every trace and transcript into <out>/traces/ and refuses
// to report a run whose trace it could not copy.
const ALL_RUNS = ['go-no-go/with-1', 'go-no-go/with-2', 'go-no-go/without-1', 'go-no-go/without-2', 'one-arm/with-1', 'one-arm/with-2'];

test('every run\'s trace and transcripts land in <out>/traces/<case>/<arm>-<n>/', () => {
  const s = setup();
  try {
    const r = s.run();
    assert.equal(r.status, 0);
    assert.equal(r.unkept, null);
    for (const id of ALL_RUNS) {
      const dir = path.join(s.out, 'traces', ...id.split('/'));
      assert.equal(readFileSync(path.join(dir, 'trace.jsonl'), 'utf8'), `{"run":"${id}"}\n`, id);
      assert.equal(readFileSync(path.join(dir, 'projects', 'cwd', 's.jsonl'), 'utf8'), `{"session":"${id}"}\n`, id);
    }
    assert.deepEqual(r.kept.map((k) => k.run), ALL_RUNS);
  } finally { s.done(); }
});

test('a run whose trace is gone, never named, outside an eval run\'s folder or not copyable is refused, and every other trace is still kept', () => {
  const cases = [
    ['FAKE_DROP', 'go-no-go/with-2', /the trace of go-no-go\/with-2 is gone: /],
    ['FAKE_EMPTY', 'one-arm/with-1', /one-arm\/with-1 ended with an error before it named a trace: auth/],
    ['FAKE_ELSEWHERE', 'go-no-go/without-1', /the trace of go-no-go\/without-1 is not in an eval run's folder: /],
    ['FAKE_DIR', 'one-arm/with-2', /the trace of one-arm\/with-2 could not be copied: /],
  ];
  for (const [env, gone, why] of cases) {
    const s = setup();
    try {
      process.env[env] = gone;
      const r = s.run();
      assert.equal(r.status, 1, env);
      assert.match(r.unkept, why, env);
      for (const id of ALL_RUNS.filter((x) => x !== gone)) assert.ok(existsSync(path.join(s.out, 'traces', ...id.split('/'), 'trace.jsonl')), `${env}: ${id}`);
    } finally { delete process.env[env]; s.done(); }
  }
});

test('an arm name the eval does not write is refused, and a run that left no transcripts is kept and counted', () => {
  let s = setup();
  try {
    process.env.FAKE_BADARM = '../escape';
    const r = s.run();
    assert.equal(r.status, 1);
    assert.match(r.unkept, /"go-no-go\/\.\.\/escape-1" is not a case and arm this script writes/);
    assert.equal(existsSync(path.join(s.out, 'traces', 'escape-1')), false);
  } finally { delete process.env.FAKE_BADARM; s.done(); }
  s = setup();
  try {
    process.env.FAKE_NOPROJ = 'go-no-go/with-1';
    const r = s.run();
    assert.equal(r.status, 0);
    assert.deepEqual(r.kept.filter((k) => !k.transcripts).map((k) => k.run), ['go-no-go/with-1']);
  } finally { delete process.env.FAKE_NOPROJ; s.done(); }
});

test('a run with no result file is refused: nothing says which sessions ran', () => {
  const s = setup();
  try {
    process.env.FAKE_NO_JSON = 'yes';
    const r = s.run();
    assert.equal(r.status, 1);
    assert.match(r.unkept, /no result file/);
  } finally { delete process.env.FAKE_NO_JSON; s.done(); }
});

test('the command line prints no row for a run whose traces were not kept', () => {
  const s = setup();
  try {
    // The command line reads the kit's own plugins and cases, so this runs on a real domain, with the stand-in.
    const id = readdirSync(path.join(KIT, 'tools/export/evals'))[0];
    const run = (env, out) => spawnSync(process.execPath, [path.join(KIT, 'tools/export/plugin-eval.mjs'), id, '--out', out, '--config', s.config, '--yes-paid'],
      { encoding: 'utf8', env: { ...process.env, CLAUDE_BIN: `"${process.execPath}" "${path.join(s.dir, 'fake-claude.mjs')}"`, ...env } });
    const bad = run({ FAKE_DROP: 'go-no-go/without-1' }, path.join(s.dir, 'bad'));
    assert.equal(bad.status, 1, bad.stderr);
    assert.match(bad.stderr, /the run is not reported: the trace of go-no-go\/without-1 is gone/);
    assert.doesNotMatch(bad.stdout, /^\|/m);
    const good = run({}, path.join(s.dir, 'good'));
    assert.equal(good.status, 0, good.stderr);
    assert.match(good.stdout, /^\| .* \| go-no-go \| 1\.00 \| 0\.50 \| \+0\.50 \|$/m);
    assert.match(good.stdout, /^kept 6 traces in .*traces$/m);
    // Unkept, stopped early and void at once: each reason is printed, the eval's own first, and exit 1.
    const all = run({ FAKE_DROP: 'one-arm/with-1', FAKE_PARTIAL: 'cost_ceiling', FAKE_SYNC: 'yes', FAKE_NOPROJ: 'go-no-go/with-2' }, path.join(s.dir, 'all'));
    assert.equal(all.status, 1, all.stderr);
    assert.match(all.stdout, /^kept 5 traces in .*traces; 1 of those runs left no session transcript in its config\/projects\/$/m);
    assert.match(all.stderr, /the run is not reported: the trace of one-arm\/with-1 is gone/);
    assert.match(all.stderr, /the eval stopped early: cost_ceiling/);
    assert.match(all.stderr, /the run does not count: after it, .*skills\/ holds synced/);
    assert.doesNotMatch(all.stdout, /^\|/m);
  } finally { s.done(); }
});

test('MAINTAINING says what the script keeps, and that only a stand-in proved it', () => {
  const text = readFileSync(path.join(KIT, 'docs/MAINTAINING.md'), 'utf8').replace(/\s+/g, ' ');
  const para = text.slice(text.indexOf('**The plugin eval.**'), text.indexOf('Day-to-day work'));
  assert.ok(EVAL_ARGS('t', 'j').includes('--keep-temp'));
  for (const s of ['passes `--keep-temp`', '`<out>/traces/<case>/<arm>-<n>/`', '`kept N traces in <out>/traces`', 'keep the whole domain\'s run from being reported', 'ended with an error before it named a trace', 'tested with a stand-in for `claude` only']) assert.ok(para.includes(s), s);
});

test('on Windows a bare claude goes through the shell, so a space or a shell character is refused before the call', () => {
  assert.match(shellProblem(['claude'], ['plugin', 'eval', 'C:/Run Folder/plugin-x'], 'win32'), /cannot pass through the Windows shell: C:\/Run Folder/);
  assert.match(shellProblem(['claude'], ['plugin', 'eval', 'C:/runs/a&b'], 'win32'), /a&b/);
  assert.equal(shellProblem(['claude'], ['plugin', 'eval', 'C:/runs/plugin-x'], 'win32'), null);
  assert.equal(shellProblem(['claude'], ['plugin', 'eval', 'C:/Run Folder/x'], 'linux'), null);
  assert.equal(shellProblem([process.execPath, 'fake.mjs'], ['C:/Run Folder/x'], 'win32'), null);
});

test('a run after which the config folder holds skills does not count', () => {
  const s = setup();
  try {
    process.env.FAKE_SYNC = 'yes';
    const r = s.run();
    assert.equal(r.status, 1);
    assert.match(r.voided, /skills\/ holds synced/);
  } finally { delete process.env.FAKE_SYNC; s.done(); }
});

test('init-bare passes only init --bare and the case name, in a scratch plugin folder', () => {
  const s = setup();
  try {
    const dir = initBare({ name: 'go-no-go', claude: s.claude });
    const [call] = s.calls();
    assert.deepEqual(call.args, ['plugin', 'eval', 'init', '--bare', 'go-no-go']);
    assert.ok(existsSync(path.join(dir, '.claude-plugin/plugin.json')));
    assert.ok(existsSync(path.join(dir, 'evals/go-no-go/prompt.md')));
    assert.throws(() => initBare({ name: 'a b; rm', claude: s.claude }), /case name/);
    rmSync(dir, { recursive: true, force: true });
  } finally { s.done(); }
});

test('the row gives the with and without scores per case, n/a where there is none, and says when the run stopped early', () => {
  assert.deepEqual(evalRows('one-domain', { costUsd: 1.25, cases: [{ name: 'go-no-go', aggregates: { score: 1, delta: 0.5 } }, { name: 'one-arm', aggregates: { score: 0.5 } }] }), [
    '| one-domain | go-no-go | 1.00 | 0.50 | +0.50 |',
    '| one-domain | one-arm | 0.50 | n/a | n/a |',
    '| one-domain | cost | $1.25 (list-price estimate) | | |',
  ]);
  assert.deepEqual(evalRows('x', { partial: true, partialReason: 'auth_failed', cases: [{ name: 'c', aggregates: {} }] }), [
    '| x | partial: auth_failed | | | |', '| x | c | n/a | n/a | n/a |', '| x | cost | $0.00 (list-price estimate) | | |']);
});

test('the shipped plugin holds no evals folder, and each case measures the plugin by tool use and regex only, within limits', () => {
  for (const id of existsSync(path.join(KIT, 'plugins')) ? readdirSync(path.join(KIT, 'plugins')) : []) assert.equal(existsSync(path.join(KIT, 'plugins', id, 'evals')), false, id);
  const root = path.join(KIT, 'tools/export/evals');
  assert.deepEqual(readdirSync(root).sort(), ['advisor-council-for-big-decisions', 'marketing-copy-emails-seo-signups']);
  for (const id of readdirSync(root)) {
    for (const c of readdirSync(path.join(root, id))) {
      const prompt = readFileSync(path.join(root, id, c, 'prompt.md'), 'utf8');
      assert.match(prompt, /^max_turns: 40$/m, `${id}/${c}`);
      assert.match(prompt, /^timeout_seconds: \d+$/m, `${id}/${c}`);
      const graders = readdirSync(path.join(root, id, c, 'graders'));
      assert.ok(graders.length >= 2, `${id}/${c}`);
      for (const g of graders) assert.match(readFileSync(path.join(root, id, c, 'graders', g), 'utf8').replace(/\r\n/g, '\n'), /^---\ntype: (tool_used|regex)\n/, `${id}/${c}/${g}`);
    }
  }
  // Claude Code 2.1.334, under --ablation with-without: a grader with `arm: with-only`, or a tool_used Skill
  // grader with no arm, only shows that the plugin fired and is not scored; but when every grader of a case is
  // of that kind, all are scored, in both arms (run 14's cold-email case). So each grader names its arm, each
  // case keeps a scored one, and the scored graders are the ones run 14 scored.
  const scored = { 'advisor-council-for-big-decisions/go-no-go': ['two-board-seats-ran.md'], 'marketing-copy-emails-seo-signups/cold-email': ['domain-skill-fired.md', 'has-a-subject-line.md'] };
  for (const [kase, want] of Object.entries(scored)) {
    const dir = path.join(root, kase, 'graders');
    const arms = Object.fromEntries(readdirSync(dir).map((g) => [g, readFileSync(path.join(dir, g), 'utf8').match(/^arm: (with-only|both)$/m)?.[1]]));
    for (const [g, arm] of Object.entries(arms)) assert.ok(arm, `${kase}/${g} names its arm`);
    assert.deepEqual(Object.keys(arms).filter((g) => arms[g] === 'both').sort(), want, kase);
  }
  assert.deepEqual(Object.keys(scored).sort(), readdirSync(root).flatMap((id) => readdirSync(path.join(root, id)).map((c) => `${id}/${c}`)).sort(), 'every case is listed');
  const seats = readFileSync(path.join(root, 'advisor-council-for-big-decisions/go-no-go/graders/two-board-seats-ran.md'), 'utf8');
  const re = new RegExp(seats.match(/^input_match: '(.*)'$/m)[1]);
  assert.ok(re.test(JSON.stringify({ subagent_type: 'advisor-council-for-big-decisions:karen-skeptic', prompt: 'x' })));
  assert.equal(re.test(JSON.stringify({ subagent_type: 'karen-skeptic', prompt: 'x' })), false, 'a seat by its bare name');
  assert.equal(re.test(JSON.stringify({ subagent_type: 'general-purpose', prompt: 'advisor-council-for-big-decisions:karen-skeptic' })), false, 'a name in the prompt');
});
