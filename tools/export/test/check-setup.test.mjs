// tools/export/test/check-setup.test.mjs
// Public issues #11 and #32: the cards' check blocks, the allowlist that keeps them to reading, and
// tools/check-setup.mjs, which runs them in a setup without the model and writes nothing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseChecks, lintChecks, refusal, checkItems, checkItemsText, cardOf, findBash, runStep } from '../../check-setup.mjs';
import { recordItem } from '../../installed.mjs';

const KIT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const card = (check) => `# Item\n\n## Steps\n\n1. x\n\n## Check\n\n${check}\n\n## Undo\n\ny\n`;

// The ids of running processes whose command line holds `text`: from /proc on Linux, ps on macOS, and on
// Windows the process table, leaving out the PowerShell that reads it (its own command line holds `text`).
function processesNaming(text) {
  if (process.platform === 'linux') {
    return readdirSync('/proc').filter((d) => /^\d+$/.test(d)).filter((d) => {
      try { return readFileSync(`/proc/${d}/cmdline`, 'utf8').split('\0').join(' ').includes(text); } catch { return false; }
    }).map(Number);
  }
  if (process.platform === 'win32') {
    const r = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command',
      `Get-CimInstance Win32_Process | Where-Object { $_.ProcessId -ne $PID -and $_.CommandLine -and $_.CommandLine.Contains('${text}') } | ForEach-Object { $_.ProcessId }`],
    { encoding: 'utf8', windowsHide: true });
    assert.equal(r.status, 0, `the process list could not be read: ${r.stderr}`);
    return String(r.stdout).split(/\r?\n/).map((s) => s.trim()).filter(Boolean).map(Number);
  }
  const r = spawnSync('ps', ['-axwwo', 'pid=,command='], { encoding: 'utf8' });
  assert.equal(r.status, 0, `the process list could not be read: ${r.stderr}`);
  return String(r.stdout).split('\n').filter((l) => l.includes(text)).map((l) => Number(l.trim().split(/\s+/)[0]));
}

// Waits up to `ms` for no process to name `text`, since an ended process can take a moment to leave the table.
async function noProcessNaming(text, ms = 5000) {
  const until = Date.now() + ms;
  let left = processesNaming(text);
  while (left.length && Date.now() < until) {
    await new Promise((r) => { setTimeout(r, 250); });
    left = processesNaming(text);
  }
  return left;
}

test('parseChecks reads run/expect pairs and install lines from the Check section only, and counts the steps for the person', () => {
  const text = card('1. **Claude:** the file is there.\n\n   ```check\n   # the guard refuses a force-push\n   run: node "$(installed guard.mjs)"; echo "exit $?"\n   expect: exit 2\n   run: grep -c x f\n   expect:\n   install: catalog/skills/guard -> .claude/skills/guard\n   ```\n\n2. **you:** ask in a new session.\n3. **you:** and once more.')
    + '\n```check\nrun: echo outside the Check section\nexpect: never read\n```\n';
  const c = parseChecks(text);
  assert.deepEqual(c.steps.map((s) => [s.run, s.expect]), [['node "$(installed guard.mjs)"; echo "exit $?"', 'exit 2'], ['grep -c x f', '']]);
  assert.deepEqual(c.install.map((i) => [i.from, i.to]), [['catalog/skills/guard', '.claude/skills/guard']]);
  assert.equal(c.manual, 2);
  assert.deepEqual(c.errors, []);
  assert.equal(c.steps[0].line, text.split('\n').findIndex((l) => l.trim().startsWith('run: node')) + 1, 'the line number is the card\'s');
  const bad = parseChecks(card('```check\nrun: a\nrun: b\nexpect: 1\nexpect: 2\nwhat is this\n```\n```check\nrun: c\n'));
  assert.equal(bad.errors.length, 5, bad.errors.join('\n'));
  assert.match(bad.errors.join('\n'), /a run: line with no expect: after it/);
  assert.match(bad.errors.join('\n'), /an expect: line with no run: before it/);
  assert.match(bad.errors.join('\n'), /not a when:, run:, expect: or install: line: what is this/);
  assert.match(bad.errors.join('\n'), /a check block is not closed/);
  assert.equal(cardOf('pack:media'), 'pack-media');
  assert.equal(cardOf('agent:skeptic'), 'skeptic');
  assert.equal(cardOf('front-door'), 'front-door');
});

test('a when: line runs a block only for the decisions it names; the card\'s prose covers the others', async (t) => {
  const c = parseChecks(card('```check\nwhen: ADOPT ADAPT\nrun: echo a\nexpect: a\n```\n\n```check\nrun: echo b\nexpect: b\n```'));
  assert.deepEqual(c.steps.map((s) => [s.run, s.when]), [['echo a', ['ADOPT', 'ADAPT']], ['echo b', null]], 'a when: line holds for its own block only');
  assert.deepEqual(c.errors, []);
  for (const [block, why] of [
    ['when: ADOPT KEEP\nrun: echo a\nexpect: a', /names decisions from ADOPT, ADAPT, FOLD, not "ADOPT KEEP"/],
    ['when: SKIP\nrun: echo a\nexpect: a', /names decisions from/],
    ['run: echo a\nexpect: a\nwhen: ADOPT', /a when: line goes first in its block, once/],
    ['when: ADOPT\nwhen: ADAPT\nrun: echo a\nexpect: a', /a when: line goes first in its block, once/],
  ]) assert.match(parseChecks(card(`\`\`\`check\n${block}\n\`\`\``)).errors.join('\n'), why, block);
  // Run: an item folded into the front door has no installed file, and its block is not run for it.
  const base = mkdtempSync(path.join(os.tmpdir(), 'kit-when-'));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const kit = path.join(base, 'kit');
  const setup = path.join(base, 'setup');
  mkdirSync(path.join(kit, 'cards'), { recursive: true });
  mkdirSync(path.join(setup, 'skills/x'), { recursive: true });
  writeFileSync(path.join(kit, 'CHANGELOG.md'), '## v9.1.0\n');
  writeFileSync(path.join(kit, 'cards/x.md'), card('```check\nwhen: ADOPT ADAPT\nrun: grep -c "^name: x" "$(installed x/SKILL.md)"\nexpect: 1\n```'));
  writeFileSync(path.join(setup, 'skills/x/SKILL.md'), '---\nname: x\n---\n');
  writeFileSync(path.join(setup, 'CLAUDE.md'), 'Rule x.\n');
  recordItem(setup, { id: 'x', decision: 'ADOPT', created: ['skills/x'] }, { kit });
  let [r] = await checkItems(setup, { kit, ids: ['x'] });
  assert.deepEqual([r.status, r.steps.length], ['pass', 1]);
  recordItem(setup, { id: 'x', decision: 'FOLD', edited: ['CLAUDE.md'] }, { kit });
  [r] = await checkItems(setup, { kit, ids: ['x'] });
  assert.deepEqual([r.status, r.steps.length], ['pass', 0], 'not run for FOLD');
  assert.match(checkItemsText([r]), /^x: pass \(1 of 1 file or key present; 1 check not run for FOLD: the card's own steps check it\)$/m, 'and the report says so');
});

test('the helpers: node refuses no file, frontdoor falls back to the setup\'s own, entry asks claude only for a plugin entry and by its recorded id', async (t) => {
  const bash = findBash();
  if (!bash) { t.skip('no bash'); return; }
  const base = mkdtempSync(path.join(os.tmpdir(), 'kit-helpers-'));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const setup = path.join(base, 'setup');
  const w = (rel, text) => { mkdirSync(path.dirname(path.join(base, rel)), { recursive: true }); writeFileSync(path.join(base, rel), text); };
  w('kit/CHANGELOG.md', '## v9.1.0\n');
  w('setup/AGENTS.md', '# Rules\n\n- handoffs/\n');
  w('setup/.claude/skills/x/SKILL.md', 'copy\n');
  w('fork/skills/y/SKILL.md', 'plugin\n');
  w('list.json', JSON.stringify([{ id: 'y@fork-market', scope: 'user', enabled: true, installPath: path.join(base, 'cache'), readFromFolder: path.join(base, 'fork') }]));
  const fwd = (p) => p.split(path.sep).join('/');
  // A claude that leaves a mark when it is called at all.
  w('bin/claude', `#!/bin/sh\necho called >> '${fwd(path.join(base, 'called.txt'))}'\ncat '${fwd(path.join(base, 'list.json'))}'\n`);
  chmodSync(path.join(base, 'bin/claude'), 0o755);
  const kit = path.join(base, 'kit');
  recordItem(setup, { id: 'x', decision: 'ADOPT', created: ['.claude/skills/x'] }, { kit });
  recordItem(setup, { id: 'y', decision: 'ADOPT', plugin: 'y@fork-market', pluginVersion: '1.0.0' }, { kit });
  const saved = process.env.STUDIO_OS_TEST_CLAUDE;
  t.after(() => { if (saved === undefined) delete process.env.STUDIO_OS_TEST_CLAUDE; else process.env.STUDIO_OS_TEST_CLAUDE = saved; });
  process.env.STUDIO_OS_TEST_CLAUDE = fwd(path.join(base, 'bin/claude'));
  const step = (run, id) => runStep({ run }, { setup, kit, id, bash, timeoutMs: 20000 });
  assert.equal((await step('node "$(installed nope.mjs)"; echo "exit $?"', 'x')).got, 'exit 2', 'no file is not an exit 0');
  assert.equal((await step('grep -c handoffs/ "$(frontdoor)"', 'x')).got, '1', 'the setup\'s own front door');
  assert.equal((await step('cat "$(entry x/SKILL.md skills/x/SKILL.md)"', 'x')).got, 'copy');
  assert.ok(!existsSync(path.join(base, 'called.txt')), 'a copy never asks claude');
  assert.equal((await step('cat "$(entry y/SKILL.md skills/y/SKILL.md)"', 'y')).got, 'plugin', 'the recorded plugin id, loaded in place');
  for (const run of ['entry x/SKILL.md skills/x/SKILL.md', 'grep -c a "$(entry a/SKILL.md skills/a/SKILL.md)"']) assert.equal(refusal(run), null, run);
  for (const run of ['entry x/SKILL.md', 'entry ../x skills/x', 'entry "x" y', 'entry x y 2>/dev/null', 'entry $ID y']) assert.ok(refusal(run), `${run} was allowed`);
});

test('the allowlist refuses a run: line that writes, reaches the network, fetches a package or runs code, however it is written', () => {
  const refused = {
    'writes a file': ['grep -c x CLAUDE.md > count.txt', 'grep x a 2>err.log', 'echo x >> notes.md', 'echo x >&2x', 'echo x 1> f', 'echo x &> f',
      'echo x >| f', 'echo x > /dev/null', 'rm -f x', 'cp a b', 'mkdir d', 'tee out', 'sort -o out f', 'sed -i s/a/b/ f', 'sed \'1e touch x\' f',
      'git -C "$SETUP" commit -m x', 'git add .', 'git -C "$SETUP" config user.name x', 'git -C "$SETUP" branch new', 'git -C "$SETUP" log --output=x',
      'git "commit"', 'gh api -X PATCH x'],
    'reaches the network': ['curl -s example.invalid', 'wget x', 'ssh host true', 'Invoke-WebRequest x', 'nc -z host 80', 'git -C "$SETUP" ls-remote'],
    'fetches or installs a package': ['npx some-tool', 'uvx skillspector --version', 'npm install x', 'npm x', 'pip install x', 'go run x', 'winget list'],
    'runs code from a string': ['eval "$CMD"', 'bash -c "$CMD"', 'bash -ec "$CMD"', 'sh -c x', 'echo "$CMD" | sh', '$SHELL -c x', 'echo \'rm -f x\' | bash',
      'bash <<< \'rm x\'', 'node -e "1"', 'node -p 1', 'python3 -cprint(1)', 'powershell -command x', 'xargs rm < list', 'source ./env', '. ./env',
      'exec x', 'awk \'{ print }\' f', 'find . -delete', 'env rm x', 'command rm x', 'time rm x', 'nohup rm x',
      'cat <(rm x)', 'echo `rm x`', 'echo "$(rm x)"', 'test "$(grep x "$(rm y)")"', 'node "$KIT/tools/installed.mjs" undo "$SETUP" x --yes',
      'node "$(installed a.mjs)" --extra', 'git -c core.fsmonitor=\'rm x\' status', '\'rm\' -f x', 'r\\m -f x', 'r""m -f x', 'grep -c "it\'s" f; rm x; echo \'z\'',
      'X=1 grep x f', 'echo $HOME', 'echo ${ID}', 'echo $\'\\x41\'', 'grep x f &', '(grep x f)', '{ grep x f; }'],
  };
  for (const [kind, runs] of Object.entries(refused)) {
    for (const run of runs) assert.ok(refusal(run), `${kind}: ${run} was allowed`);
  }
  for (const run of ['grep -cE \'^@AGENTS\\.md[[:space:]]*$\' "$(installed CLAUDE.md)"', 'git -C "$SETUP" check-ignore -q x 2>/dev/null && echo ignored',
    'git -C "$SETUP" config --get core.hooksPath', 'echo \'{"tool_input":{"command":"git push --force origin main"}}\' | node "$(installed guard.mjs)" 2>&1; echo "exit $?"',
    'test -f a >&2 || echo no', 'grep -c x a 2>/dev/null', 'ls "$SETUP" | grep -c y', 'grep -c install AGENTS.md', 'grep -c \'a > b\' f',
    'test "$(grep -ci worktree "$(frontdoor)")" -ge 1 && echo yes || echo no', '[ -f "$SETUP/x" ] && echo yes', 'cat "$(installed a.md)" | wc -l']) {
    assert.equal(refusal(run), null, run);
  }
  assert.match(lintChecks('cards/x.md', card('```check\nrun: rm x\nexpect: 1\n```')).join('\n'), /^cards\/x\.md:\d+ check block: a run: line the allowlist refuses \(a command that is not on the list of readers/);
  for (const line of ['install: ../x -> y', 'install: x -> /etc/y', 'install: /etc/x -> y', 'install: C:/x -> y', 'install: x -> ~/y']) {
    assert.match(lintChecks('cards/x.md', card(`\`\`\`check\n${line}\n\`\`\``)).join('\n'), /must stay inside the kit and the setup/, line);
  }
});

test('findBash: the bash beside the installed git on Windows, never the WSL launcher; null when there is none', (t) => {
  const base = mkdtempSync(path.join(os.tmpdir(), 'kit-bash-'));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  mkdirSync(path.join(base, 'Git/bin'), { recursive: true });
  writeFileSync(path.join(base, 'Git/bin/bash.exe'), '');
  const git = (out) => () => ({ status: 0, stdout: out });
  assert.equal(findBash({ platform: 'win32', env: {}, run: git(path.join(base, 'Git/mingw64/libexec/git-core')) }), path.join(base, 'Git/bin/bash.exe'));
  assert.equal(findBash({ platform: 'win32', env: { CLAUDE_CODE_GIT_BASH_PATH: path.join(base, 'Git/bin/bash.exe') }, run: git('') }), path.join(base, 'Git/bin/bash.exe'));
  mkdirSync(path.join(base, 'Windows/System32'), { recursive: true });
  writeFileSync(path.join(base, 'Windows/System32/bash.exe'), '');
  const none = findBash({ platform: 'win32', env: { CLAUDE_CODE_GIT_BASH_PATH: path.join(base, 'Windows/System32/bash.exe') }, run: () => ({ error: new Error('no git') }) });
  assert.ok(none === null || !/system32/i.test(none), 'the WSL launcher is never chosen');
  assert.equal(findBash({ platform: 'linux', env: {} }), 'bash');
});

function fixture(t) {
  const base = mkdtempSync(path.join(os.tmpdir(), 'kit-check-setup-'));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const kit = path.join(base, 'kit');
  const setup = path.join(base, 'setup');
  const w = (root, rel, text) => { mkdirSync(path.dirname(path.join(root, rel)), { recursive: true }); writeFileSync(path.join(root, rel), text); };
  w(kit, 'CHANGELOG.md', '# Changelog\n\n## v9.1.0 (2026-11-26)\n');
  w(kit, 'catalog/features.json', JSON.stringify({ modules: [], domains: [] }));
  w(kit, 'cards/good.md', card('```check\nrun: grep -c "^@AGENTS" "$(installed CLAUDE.md)"\nexpect: 1\nrun: test -f "$SETUP/AGENTS.md" && echo "id $ID"\nexpect: id good\n```\n\n1. **you:** ask "what must you never do?"'));
  w(kit, 'cards/bad.md', card('```check\nrun: grep -c never "$(installed notes.md)"\nexpect: 1\nrun: grep -c x "$(installed nope.md)"\nexpect: 1\n```'));
  w(kit, 'cards/plain.md', card('1. **you:** look at it.'));
  w(kit, 'cards/rule.md', card('```check\nrun: test "$(grep -ci worktree "$(frontdoor)")" -ge 1 && echo yes || echo no\nexpect: yes\n```'));
  w(kit, 'cards/sly.md', card('```check\nrun: rm -f "$SETUP/notes.md"; echo 1\nexpect: 1\n```'));
  w(kit, 'cards/slow.md', card('```check\nrun: tail -f "$(installed slow.md)"\nexpect: never\n```'));
  w(kit, 'cards/hooked.md', card('1. **you:** start a session.'));
  w(setup, 'CLAUDE.md', '@AGENTS.md\n');
  w(setup, 'AGENTS.md', '# Rules\n');
  w(setup, 'notes.md', 'nothing here\n');
  w(setup, 'gone.md', 'x');
  w(setup, 'slow.md', 'x');
  w(setup, 'only/CLAUDE.md', 'Use a worktree for each branch.\n');
  w(setup, '.claude/settings.json', JSON.stringify({ hooks: { Stop: [] } }));
  const opts = { kit, home: path.join(base, 'home'), today: '2026-11-26' };
  recordItem(setup, { id: 'good', decision: 'ADOPT', created: ['CLAUDE.md', 'AGENTS.md'] }, opts);
  recordItem(setup, { id: 'bad', decision: 'ADAPT', created: ['notes.md'] }, opts);
  recordItem(setup, { id: 'plain', decision: 'ADOPT', created: ['gone.md'] }, opts);
  recordItem(setup, { id: 'rule', decision: 'FOLD', edited: ['only/CLAUDE.md'] }, opts);
  recordItem(setup, { id: 'sly', decision: 'ADOPT', created: ['notes.md'] }, opts);
  recordItem(setup, { id: 'hooked', decision: 'ADOPT', settings: ['.claude/settings.json#hooks.Stop'] }, opts);
  recordItem(setup, { id: 'skipped', decision: 'SKIP' }, opts);
  rmSync(path.join(setup, 'gone.md'));
  return { kit, setup, w, opts };
}

// Every file under a folder with its bytes and its modification time.
const snapshot = (root) => readdirSync(root, { recursive: true }).map(String).sort().map((r) => {
  const s = statSync(path.join(root, r));
  return s.isFile() ? `${r} ${createHash('sha256').update(readFileSync(path.join(root, r))).digest('hex')} ${s.mtimeMs}` : `${r}/`;
});

test('checkItems: files and keys present, each check run in the setup, a refused block never run; it writes nothing', async (t) => {
  const f = fixture(t);
  const before = snapshot(f.setup);
  const results = await checkItems(f.setup, { kit: f.kit, ids: ['good', 'bad', 'plain', 'rule', 'sly', 'hooked', 'skipped'] });
  assert.deepEqual(snapshot(f.setup), before, 'the setup is byte for byte and time for time as it was');
  assert.deepEqual(results.map((r) => `${r.id} ${r.status}`), ['good pass', 'bad fail', 'plain fail', 'rule pass', 'sly fail', 'hooked pass'], 'a SKIP is not checked');
  const by = Object.fromEntries(results.map((r) => [r.id, r]));
  assert.deepEqual(by.good.steps.map((s) => [s.got, s.pass]), [['1', true], ['id good', true]]);
  assert.equal(by.good.manual, 1);
  assert.equal(by.bad.steps[0].got, '0');
  assert.match(by.bad.steps[1].stderr, /no file nope\.md recorded for bad/, 'the reason a helper failed is shown');
  assert.deepEqual(by.plain.missing, ['gone.md']);
  assert.deepEqual(by.sly.steps, [], 'a block the allowlist refuses is not run');
  assert.ok(statSync(path.join(f.setup, 'notes.md')));
  const text = checkItemsText(results);
  assert.match(text, /^good: pass \(2 of 2 files and keys present; 2 of 2 checks passed; 1 step for you, from cards\/good\.md\)$/m);
  assert.match(text, /^bad: fail \(1 of 1 file or key present; 0 of 2 checks passed\)$/m);
  assert.match(text, /^ {2}failed {2}grep -c never "\$\(installed notes\.md\)"\n {4}expected: 1\n {4}printed: 0$/m);
  assert.match(text, /^ {4}error: error: no file nope\.md recorded for bad \/ /m);
  assert.match(text, /^plain: fail \(0 of 1 file or key present; 1 step for you, from cards\/plain\.md\)\n {2}missing {2}gone\.md$/m);
  assert.match(text, /^sly: fail .*\n {2}not run {2}cards\/sly\.md:\d+ check block: a run: line the allowlist refuses/m);
  // A settings key the install added, taken out since: the item fails.
  f.w(f.setup, '.claude/settings.json', JSON.stringify({ hooks: {} }));
  const [hooked] = await checkItems(f.setup, { kit: f.kit, ids: ['hooked'] });
  assert.equal(hooked.status, 'fail');
  assert.match(checkItemsText([hooked]), /^hooked: fail \(0 of 1 file or key present; 1 step for you, from cards\/hooked\.md\)\n {2}missing {2}\.claude\/settings\.json#hooks\.Stop$/m);
});

test('a step that runs past its time fails, and a missing bash is an error, not a failed item', async (t) => {
  const f = fixture(t);
  recordItem(f.setup, { id: 'slow', decision: 'ADOPT', created: ['slow.md'] }, f.opts);
  const [slow] = await checkItems(f.setup, { kit: f.kit, ids: ['slow'], timeoutMs: 1500 });
  assert.equal(slow.status, 'fail');
  assert.match(slow.steps[0].error, /timed out/);
  // Nothing the step started outlives it: its tail -f names this test's own folder, and is gone.
  assert.deepEqual(await noProcessNaming(path.basename(path.dirname(f.setup))), [], 'a process the timed-out step started still runs');
  await assert.rejects(checkItems(f.setup, { kit: f.kit, ids: ['good'], bash: null }), /bash was not found/);
  await assert.rejects(checkItems(f.setup, { kit: f.kit, ids: ['good'], bash: path.join(f.setup, 'no-such-bash') }), /could not start/);
});

test('a step that prints more than 1 MiB fails at once, and leaves nothing running', async (t) => {
  const f = fixture(t);
  f.w(f.kit, 'cards/flood.md', card('```check\nrun: cat /dev/zero "$(installed slow.md)"\nexpect: never\n```'));
  recordItem(f.setup, { id: 'flood', decision: 'ADOPT', created: ['slow.md'] }, f.opts);
  const started = Date.now();
  const [flood] = await checkItems(f.setup, { kit: f.kit, ids: ['flood'], timeoutMs: 20000 });
  assert.equal(flood.status, 'fail');
  assert.match(flood.steps[0].error, /printed more than 1 MiB/);
  assert.ok(Date.now() - started < 15000, 'stopped by the size limit, not the time limit');
  assert.deepEqual(await noProcessNaming(path.basename(path.dirname(f.setup))), [], 'the flooding step still runs');
});

test('a step whose shell ends but leaves a child holding its output settles at its time limit', async (t) => {
  const f = fixture(t);
  // The allowlist refuses &, so no card can do this; runStep is called directly. sleep ends on its own.
  const started = Date.now();
  const r = await runStep({ run: 'sleep 6 & echo started' }, { setup: f.setup, kit: f.kit, id: 'x', bash: findBash(), timeoutMs: 1000 });
  assert.ok(Date.now() - started < 4000, `settled after ${Date.now() - started} ms, not when the child ended`);
  assert.match(r.error, /timed out/);
});

test('an interrupted check stops the step it was running', { skip: process.platform === 'win32' && 'Node cannot send Ctrl+C to another process on Windows' }, async (t) => {
  const f = fixture(t);
  recordItem(f.setup, { id: 'slow', decision: 'ADOPT', created: ['slow.md'] }, f.opts);
  const name = path.basename(path.dirname(f.setup));
  const script = `import { checkItems } from ${JSON.stringify(new URL('../../check-setup.mjs', import.meta.url).href)};
await checkItems(${JSON.stringify(f.setup)}, { kit: ${JSON.stringify(f.kit)}, ids: ['slow'], timeoutMs: 60000 });`;
  const child = spawn(process.execPath, ['--input-type=module', '-e', script], { stdio: 'ignore' });
  // The script's own command line names the folder too: the step has started once another process does.
  const step = () => processesNaming(name).filter((pid) => pid !== child.pid);
  const until = Date.now() + 10000;
  while (!step().length && Date.now() < until) await new Promise((r) => { setTimeout(r, 100); });
  assert.ok(step().length, 'the step started');
  const ended = new Promise((r) => { child.on('exit', (code, signal) => r(signal)); });
  child.kill('SIGINT');
  assert.equal(await ended, 'SIGINT', 'the check ends as an interrupted program does');
  assert.deepEqual(await noProcessNaming(name), [], 'the step outlived the interrupted check');
});

// v4.0.0: a domain installed as a plugin. The helper `plugin <name>@<marketplace>` asks `claude plugin list
// --json`, run in the setup, where the plugin loads from. A stand-in claude, named by CLAUDE_BIN, prints a
// made-up list, so a real claude on this machine is never called.
test('the plugin helper prints where an enabled plugin loads from, not installed, or that the check could not run, which never passes', async (t) => {
  const bash = findBash();
  if (!bash) { t.skip('no bash'); return; }
  const f = fixture(t);
  const base = path.dirname(f.setup);
  const fwd = (p) => p.split(path.sep).join('/');
  const install = path.join(base, 'home/.claude/plugins/cache/studio-os/media/4.0.0');
  f.w(install, '.claude-plugin/plugin.json', '{"name":"media","version":"4.0.0"}');
  f.w(base, 'list.json', JSON.stringify([
    { id: 'media@studio-os', scope: 'user', enabled: true, installPath: install },
    { id: 'off@studio-os', scope: 'user', enabled: false, installPath: path.join(base, 'off') },
  ]));
  f.w(base, 'bin/claude', `#!/bin/sh\ntest "$1 $2 $3" = "plugin list --json" || exit 9\ncat '${fwd(path.join(base, 'list.json'))}'\n`);
  chmodSync(path.join(base, 'bin/claude'), 0o755);
  f.w(f.kit, 'cards/pack-media.md', card('```check\nrun: test -f "$(plugin media@studio-os)/.claude-plugin/plugin.json" && echo found || echo absent\nexpect: found\n```'));
  // A block whose last line does not depend on the helper's output: only the mark says it could not run.
  f.w(f.kit, 'cards/pack-quiet.md', card('```check\nrun: test "$(plugin media@studio-os)" != "not installed" && echo present\nexpect: present\n```'));
  recordItem(f.setup, { id: 'pack-media', decision: 'ADOPT', plugin: 'media@studio-os', pluginVersion: '4.0.0' }, f.opts);
  recordItem(f.setup, { id: 'pack-quiet', decision: 'ADOPT', plugin: 'media@studio-os', pluginVersion: '4.0.0' }, f.opts);
  const saved = process.env.STUDIO_OS_TEST_CLAUDE;
  t.after(() => { if (saved === undefined) delete process.env.STUDIO_OS_TEST_CLAUDE; else process.env.STUDIO_OS_TEST_CLAUDE = saved; });
  process.env.STUDIO_OS_TEST_CLAUDE = fwd(path.join(base, 'bin/claude'));
  const step = (run) => runStep({ run }, { setup: f.setup, kit: f.kit, id: 'pack-media', bash, timeoutMs: 20000 });
  assert.equal((await step('plugin media@studio-os')).got, fwd(install));
  assert.equal((await step('plugin off@studio-os')).got, 'not installed', 'a disabled plugin is not installed for this folder');
  assert.equal((await step('plugin other@studio-os')).got, 'not installed');
  let [r] = await checkItems(f.setup, { kit: f.kit, ids: ['pack-media'], bash });
  assert.equal(r.status, 'pass', checkItemsText([r]));
  assert.match(checkItemsText([r]), /^pack-media: pass \(0 of 0 files and keys present; 1 of 1 check passed\)$/m);
  // Without claude: the helper says so, and the item is neither a pass nor a fail, whatever the step prints last.
  process.env.STUDIO_OS_TEST_CLAUDE = fwd(path.join(base, 'bin/no-such-claude'));
  const none = await step('plugin media@studio-os');
  assert.equal(none.got, 'plugin check could not run');
  assert.equal(none.couldNotRun, true);
  assert.match(none.stderr, /plugin check could not run: claude plugin list --json printed no list/);
  const results = await checkItems(f.setup, { kit: f.kit, ids: ['pack-media', 'pack-quiet'], bash });
  assert.deepEqual(results.map((x) => x.status), ['could not run', 'could not run']);
  assert.equal(results[1].steps[0].got, 'present', 'the step printed what its block expects, and still did not pass');
  assert.match(checkItemsText(results), /^pack-media: could not run \(0 of 0 files and keys present; 0 of 1 check passed, 1 could not run\)\n {2}could not run {2}test -f /m);  // The allowlist takes the helper with one <name>@<marketplace>, and in no other shape.
  for (const run of ['plugin media@studio-os', 'test -d "$(plugin media@studio-os)" && echo yes', 'plugin a.b-c_d@e-f.g']) assert.equal(refusal(run), null, run);
  for (const run of ['plugin media', 'plugin', 'plugin a@b c@d', 'plugin "a@b"', 'plugin $ID@studio-os', 'plugin "$(echo a)"@b', 'plugin a@b > out', 'plugin -x@b',
    'plugin a@b 2>/dev/null', 'test "$(plugin a@b 2>&1)" = x', 'plugin a@b >/dev/null || echo gone']) assert.ok(refusal(run), `${run} was allowed`);
});

// A kit plugin (from the snapshot's marketplace) passes only when it loads from its snapshot folder: the check
// reads `claude plugin list --json` in the setup once, as the card helpers do, so a plugin repointed to the kit
// folder or another snapshot fails here even when its card's block, which follows readFromFolder, passes.
test('checkItems fails a kit plugin that does not load from its snapshot folder, and cannot pass one it could not read', async (t) => {
  const bash = findBash();
  if (!bash) { t.skip('no bash'); return; }
  const f = fixture(t);
  const base = path.dirname(f.setup);
  const fwd = (p) => p.split(path.sep).join('/');
  const snap = path.join(f.setup, 'adoption/plugins/plugins/media');
  const kitFolder = path.join(f.kit, 'plugins/media');
  for (const d of [snap, kitFolder]) f.w(d, 'skills/media/SKILL.md', '---\nname: media\n---\n');
  f.w(f.kit, 'cards/pack-media.md', card('```check\nrun: test -f "$(plugin media@my-studio-os)/skills/media/SKILL.md" && echo found\nexpect: found\n```'));
  recordItem(f.setup, { id: 'pack-media', decision: 'ADOPT', plugin: 'media@my-studio-os', pluginVersion: '4.0.0' }, f.opts);
  const list = (entries) => f.w(base, 'list.json', JSON.stringify(entries));
  const row = (over) => [{ id: 'media@my-studio-os', scope: 'user', enabled: true, installPath: path.join(base, 'cache'), readFromFolder: snap, ...over }];
  // The list is what claude prints in the setup (its own settings can turn a plugin off there): the stand-in
  // answers only from a folder that holds the record.
  f.w(base, 'bin/claude', `#!/bin/sh\ntest "$1 $2 $3" = "plugin list --json" || exit 9\ntest -f adoption/installed.json || exit 8\ncat '${fwd(path.join(base, 'list.json'))}'\n`);
  chmodSync(path.join(base, 'bin/claude'), 0o755);
  const saved = process.env.STUDIO_OS_TEST_CLAUDE;
  t.after(() => { if (saved === undefined) delete process.env.STUDIO_OS_TEST_CLAUDE; else process.env.STUDIO_OS_TEST_CLAUDE = saved; });
  process.env.STUDIO_OS_TEST_CLAUDE = fwd(path.join(base, 'bin/claude'));
  const one = async () => (await checkItems(f.setup, { kit: f.kit, ids: ['pack-media'], bash }))[0];
  list(row({}));
  let r = await one();
  assert.equal(r.status, 'pass', checkItemsText([r]));
  assert.match(checkItemsText([r]), /^pack-media: pass \(.*; it loads from its snapshot folder\)$/m);
  // Repointed to the kit folder: the card's block still finds the file, and the item fails.
  list(row({ readFromFolder: kitFolder }));
  r = await one();
  assert.equal(r.steps[0].pass, true, 'the block follows readFromFolder');
  assert.equal(r.status, 'fail');
  assert.ok(checkItemsText([r]).includes(`\n  loads from ${fwd(kitFolder)}, not from its snapshot folder ${fwd(snap)}`), checkItemsText([r]));
  // Not loaded here, and no list to read: with the card's block in play its plugin helper would fail too, so
  // these two run on a card with no block, where only the plugin's own verdict decides.
  f.w(f.kit, 'cards/pack-media.md', card('1. **you:** start a session.'));
  list(row({}));
  r = await one();
  assert.equal(r.status, 'pass', checkItemsText([r]));
  list([]);
  r = await one();
  assert.equal(r.status, 'fail');
  assert.match(checkItemsText([r]), /\n {2}not loaded {2}Claude Code does not load media@my-studio-os in the setup \(not listed, or not enabled\)/);
  // No list to read (not JSON, or JSON that is not a list): never a pass.
  for (const text of ['not json', '{"plugins":[]}']) {
    f.w(base, 'list.json', text);
    r = await one();
    assert.equal(r.status, 'could not run', `${text}: ${checkItemsText([r])}`);
    assert.match(checkItemsText([r]), /\n {2}could not run {2}where media@my-studio-os loads from: claude plugin list --json printed no list/);
  }
  // A failure outranks it: a block that fails on its own, with no list, is a fail, and both lines show.
  f.w(f.kit, 'cards/pack-media.md', card('```check\nrun: echo no\nexpect: yes\n```'));
  r = await one();
  assert.equal(r.status, 'fail', checkItemsText([r]));
  assert.match(checkItemsText([r]), /could not run {2}where media@my-studio-os loads from/);
  assert.match(checkItemsText([r]), /\n {2}failed {2}echo no/);
});

test('the command line: exit 0 when every item passes, 1 when one fails, 2 with no record or bad input', (t) => {
  const f = fixture(t);
  const run = (...a) => spawnSync(process.execPath, [path.join(KIT, 'tools/check-setup.mjs'), ...a], { encoding: 'utf8' });
  // The real kit has no cards named good or plain, so only the record's files are checked here.
  let r = run(f.setup, 'good');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /^good: pass \(2 of 2 files and keys present; no card in this kit\)$/m);
  r = run(f.setup, 'plain');
  assert.equal(r.status, 1);
  assert.equal(run(path.join(f.setup, 'nope')).status, 2);
  const empty = path.join(f.setup, '..', 'empty');
  mkdirSync(empty);
  r = run(empty);
  assert.equal(r.status, 2);
  assert.match(r.stderr, /no install record/);
});
