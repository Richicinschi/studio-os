// tools/export/test/paid-run.test.mjs
// The guard every run that calls the model goes through (the light-path run, the plugin eval): it starts only on
// --yes-paid, in a Claude Code config folder of its own that loads nothing beside what the run tests, whose
// transcripts are kept, and a refusal writes nothing. The tests run against a fake home, never the real one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { paidRunGuard, KEEP_DAYS } from '../paid-run.mjs';

const realEnv = { HOME: process.env.HOME, USERPROFILE: process.env.USERPROFILE, CLAUDE_CONFIG_DIR: process.env.CLAUDE_CONFIG_DIR };
const home = mkdtempSync(path.join(os.tmpdir(), 'kit-paid-home-'));
mkdirSync(path.join(home, '.claude'));
writeFileSync(path.join(home, '.claude/settings.json'), '{"model":"theirs"}\n');
test.before(() => { process.env.HOME = home; process.env.USERPROFILE = home; delete process.env.CLAUDE_CONFIG_DIR; });
test.after(() => {
  for (const [k, v] of Object.entries(realEnv)) if (v === undefined) delete process.env[k]; else process.env[k] = v;
  rmSync(home, { recursive: true, force: true });
});
const folder = () => mkdtempSync(path.join(os.tmpdir(), 'kit-paid-'));
const settingsOf = (dir) => (existsSync(path.join(dir, 'settings.json')) ? readFileSync(path.join(dir, 'settings.json'), 'utf8') : null);
// Each refusal throws its reason and leaves the folder's settings as they were.
const refuses = (args, re, dir = args.config) => {
  const before = dir && settingsOf(dir);
  assert.throws(() => paidRunGuard(args), re);
  if (dir) assert.equal(settingsOf(dir), before, 'a refused run wrote');
};

test('refuses without --yes-paid, and a yes that is not true', () => {
  const config = folder();
  try {
    refuses({ yesPaid: false, config }, /--yes-paid/);
    refuses({ config }, /--yes-paid/);
    refuses({ yesPaid: 'true', config }, /--yes-paid/);
  } finally { rmSync(config, { recursive: true, force: true }); }
});

test('refuses the person\'s own folder by any name, the folder CLAUDE_CONFIG_DIR names, and no folder', () => {
  const own = path.join(home, '.claude');
  refuses({ yesPaid: true, config: own }, /your own Claude Code folder/);
  refuses({ yesPaid: true, config: `${own}${path.sep}` }, /your own Claude Code folder/);
  if (process.platform === 'win32') refuses({ yesPaid: true, config: own.toUpperCase() }, /your own Claude Code folder/, own);
  const link = path.join(folder(), 'link');
  symlinkSync(own, link, process.platform === 'win32' ? 'junction' : 'dir');
  refuses({ yesPaid: true, config: link }, /your own Claude Code folder/, own);
  const active = folder();
  try {
    process.env.CLAUDE_CONFIG_DIR = active;
    refuses({ yesPaid: true, config: active }, /your own Claude Code folder/);
  } finally { delete process.env.CLAUDE_CONFIG_DIR; rmSync(active, { recursive: true, force: true }); }
  assert.equal(readFileSync(path.join(own, 'settings.json'), 'utf8'), '{"model":"theirs"}\n');
  refuses({ yesPaid: true }, /--config/);
  refuses({ yesPaid: true, config: path.join(os.tmpdir(), 'kit-paid-no-such-folder') }, /is not a folder/, null);
});

test('refuses a config folder that loads anything beside what the run tests', () => {
  const cases = [
    ['skills/someone/SKILL.md', /skills\/ holds someone/], ['agents/reviewer.md', /agents\/ holds reviewer\.md/],
    ['skills/synced/pdf/SKILL.md', /skills\/ holds synced/], ['commands/deploy.md', /commands\/ holds deploy\.md/],
    ['CLAUDE.md', /holds a CLAUDE\.md/],
  ];
  for (const [rel, re] of cases) {
    const config = folder();
    try {
      mkdirSync(path.dirname(path.join(config, rel)), { recursive: true });
      writeFileSync(path.join(config, rel), 'x\n');
      refuses({ yesPaid: true, config }, re);
    } finally { rmSync(config, { recursive: true, force: true }); }
  }
  for (const [text, re] of [['{"hooks":{}}', /sets hooks/], ['{"enabledPlugins":{}}', /sets enabledPlugins/]]) {
    const config = folder();
    try { writeFileSync(path.join(config, 'settings.json'), text); refuses({ yesPaid: true, config }, re); } finally { rmSync(config, { recursive: true, force: true }); }
  }
  const config = folder();
  try { writeFileSync(path.join(config, 'skills'), 'a file\n'); refuses({ yesPaid: true, config }, /skills in .* is not a folder/); } finally { rmSync(config, { recursive: true, force: true }); }
});

test('keeps every transcript: writes cleanupPeriodDays where settings.json has none, and refuses a short, wrong-type or unreadable setting', () => {
  const config = folder();
  try {
    mkdirSync(path.join(config, 'skills'));
    mkdirSync(path.join(config, 'agents'));
    assert.equal(paidRunGuard({ yesPaid: true, config }), path.resolve(config));
    assert.equal(JSON.parse(settingsOf(config)).cleanupPeriodDays, KEEP_DAYS);
    writeFileSync(path.join(config, 'settings.json'), `${String.fromCharCode(0xfeff)}${JSON.stringify({ model: 'sonnet' })}`);
    paidRunGuard({ yesPaid: true, config });
    assert.deepEqual(JSON.parse(settingsOf(config)), { model: 'sonnet', cleanupPeriodDays: KEEP_DAYS });
    writeFileSync(path.join(config, 'settings.json'), JSON.stringify({ cleanupPeriodDays: KEEP_DAYS }));
    paidRunGuard({ yesPaid: true, config });
    for (const [text, re] of [[{ cleanupPeriodDays: 30 }, /cleanupPeriodDays is 30/], [{ cleanupPeriodDays: '36500' }, /cleanupPeriodDays is "36500"/],
      [{ cleanupPeriodDays: [36500] }, /cleanupPeriodDays is \[36500\]/], ['"x"', /not a JSON object/], ['null', /not a JSON object/], ['{oops', /not JSON/]]) {
      writeFileSync(path.join(config, 'settings.json'), typeof text === 'string' ? text : JSON.stringify(text));
      refuses({ yesPaid: true, config }, re);
    }
  } finally { rmSync(config, { recursive: true, force: true }); }
});

test('returns the folder as an absolute path, for the caller to hand on as CLAUDE_CONFIG_DIR', () => {
  const config = folder();
  const cwd = process.cwd();
  try {
    process.chdir(path.dirname(config));
    // The same folder, compared resolved: on macOS the temp folder is reached through a link (/var -> /private/var),
    // and the working folder comes back resolved.
    const dir = paidRunGuard({ yesPaid: true, config: path.basename(config) });
    assert.ok(path.isAbsolute(dir), dir);
    assert.equal(realpathSync(dir), realpathSync(config));
  } finally { process.chdir(cwd); rmSync(config, { recursive: true, force: true }); }
});
