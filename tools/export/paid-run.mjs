// tools/export/paid-run.mjs
// The guard in front of every run that calls the model (the light-path run, the plugin eval). Such a run costs
// money, so it starts only when asked with --yes-paid. It runs in a Claude Code config folder of its own, never
// the person's own (~/.claude, or the folder CLAUDE_CONFIG_DIR names for this shell), and that folder holds no
// skills, agents, commands or user CLAUDE.md, and its settings name no hooks or plugins: those would load beside
// what the run tests. A skill synced from a claude.ai account lands in skills/ and is refused too; skills that
// sync while a run goes on are the caller's to check after it (call the guard again).
// No transcript is deleted, so the folder's settings.json keeps them: the guard writes cleanupPeriodDays 36500
// where the file has none and refuses anything else below that. A project's or a managed setting can still
// override it, so callers start their runs in a scratch folder with no .claude/ settings.
// It returns the folder as an absolute path; callers set CLAUDE_CONFIG_DIR to that value, never to what they
// were given. A refusal writes nothing.
import { existsSync, readdirSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const KEEP_DAYS = 36500;
const LOADED = ['skills', 'agents', 'commands'];

// Two paths name one folder when the file system says so (device and inode), whatever their spelling: a short
// 8.3 name, another case, a link or a junction.
function sameFolder(a, b) {
  try {
    const x = statSync(a, { bigint: true });
    const y = statSync(b, { bigint: true });
    return x.dev === y.dev && x.ino === y.ino;
  } catch {
    const real = (p) => { try { return realpathSync.native(p); } catch { return path.resolve(p); } };
    const fold = process.platform === 'win32' || process.platform === 'darwin' ? (s) => s.toLowerCase() : (s) => s;
    return fold(real(a)) === fold(real(b));
  }
}

export function paidRunGuard({ yesPaid, config } = {}) {
  if (yesPaid !== true) throw new Error('this run calls the model and costs money: pass --yes-paid to start it');
  if (!config) throw new Error('pass --config <folder>: a Claude Code config folder of its own for this run');
  const dir = path.resolve(config);
  if (!existsSync(dir) || !statSync(dir).isDirectory()) throw new Error(`${dir} is not a folder: make the run's config folder first`);
  const own = [path.join(os.homedir(), '.claude'), process.env.CLAUDE_CONFIG_DIR].filter(Boolean);
  if (own.some((o) => sameFolder(dir, o))) throw new Error(`${dir} is your own Claude Code folder: give the run a config folder of its own`);
  for (const sub of LOADED) {
    const p = path.join(dir, sub);
    if (!existsSync(p)) continue;
    if (!statSync(p).isDirectory()) throw new Error(`${sub} in ${dir} is not a folder: remove it`);
    const found = readdirSync(p);
    if (found.length) throw new Error(`${sub}/ holds ${found.slice(0, 3).join(', ')}${found.length > 3 ? ` and ${found.length - 3} more` : ''} in ${dir}: the run would load them beside what it tests`);
  }
  if (existsSync(path.join(dir, 'CLAUDE.md'))) throw new Error(`${dir} holds a CLAUDE.md: the run would load it beside what it tests`);
  const file = path.join(dir, 'settings.json');
  let settings = {};
  if (existsSync(file)) {
    try { settings = JSON.parse(readFileSync(file, 'utf8').replace(new RegExp('^' + String.fromCharCode(0xfeff)), '')); } catch { throw new Error(`${file} is not JSON: fix it or remove it`); }
    if (!settings || typeof settings !== 'object' || Array.isArray(settings)) throw new Error(`${file} is not a JSON object: fix it or remove it`);
  }
  for (const key of ['hooks', 'enabledPlugins']) if (key in settings) throw new Error(`${file} sets ${key}: the run would load them beside what it tests`);
  const days = settings.cleanupPeriodDays;
  if (days === undefined) writeFileSync(file, `${JSON.stringify({ ...settings, cleanupPeriodDays: KEEP_DAYS }, null, 2)}\n`);
  else if (!(Number.isInteger(days) && days >= KEEP_DAYS)) throw new Error(`${file}: cleanupPeriodDays is ${JSON.stringify(days)}; a run keeps its transcripts, so it must be a whole number of ${KEEP_DAYS} or more`);
  return dir;
}
