// tools/export/plugin-eval.mjs
// `claude plugin eval` for one domain's plugin, with and without it. The command publishes its HTML report to
// claude.ai unless --no-publish is given, so the kit reaches it only through this file, which checks the whole
// argument list right before every call. A run calls the model and costs money: it starts only through
// paidRunGuard (--yes-paid, a config folder of its own that loads nothing beside the plugin). The config folder
// needs a sign-in the run can use: a token from `claude setup-token` in CLAUDE_CODE_OAUTH_TOKEN, never /login.
//   node tools/export/plugin-eval.mjs <id> --out <folder> --config <folder> --yes-paid
//       copies plugins/<id>/ and tools/export/evals/<id>/ into <out>/plugin-<id>/ (the cases never ship in the
//       plugin), runs the eval there with CLAUDE_CONFIG_DIR set to the checked folder, writes <out>/<id>.json and
//       prints the rows. It refuses an --out that already holds a run, so a paid result is never overwritten.
//       --keep-temp keeps each run's folder, which the eval otherwise removes with its trace; each trace and the
//       run's transcripts are copied to <out>/traces/<case>/<arm>-<n>/, and a run whose trace could not be
//       copied is not reported (exit 1).
//       --threshold 0: exit 1 means the run failed, not that a case scored below 1.0; read the rows.
//   node tools/export/plugin-eval.mjs --init-bare <case>
//       `claude plugin eval init --bare <case>` in a scratch plugin folder: a blank case template, no model call.
// CLAUDE_BIN, when set, is the claude command to run (a command and its arguments, split as SKILLSPECTOR_CMD is).
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { paidRunGuard } from './paid-run.mjs';
import { scannerCommand } from './scan.mjs';

const KIT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const NAME = /^[a-z0-9][a-z0-9-]*$/;

export const EVAL_ARGS = (target, json) => ['plugin', 'eval', target, '--no-publish', '--keep-temp', '--ablation', 'with-without', '--runs', '2',
  '--max-cost-usd', '10', '--threshold', '0', '--trust-plugin', '--json', json];
const INIT_ARGS = (name) => ['plugin', 'eval', 'init', '--bare', name];

// The one check every call passes right before it is spawned: the list is exactly the one this file builds, so
// no flag is missing, repeated, rewritten as --x=y, or added (--publish-report).
function checkArgs(call, expected) {
  if (!isDeepStrictEqual(call, expected)) throw new Error(`plugin-eval: refused before the call: the arguments are not ${expected.join(' ')}`);
}

// On Windows the installed `claude` is a .cmd shim, which only a shell finds, and the shell splits on spaces and
// reads its own characters, so such an argument is refused before anything is spawned.
export function shellProblem(claude, args, platform = process.platform) {
  if (platform !== 'win32' || claude.length !== 1) return null;
  const bad = [claude[0], ...args].find((a) => /[\s"&|<>^%!]/.test(a));
  return bad ? `plugin-eval: a path with a space or a shell character cannot pass through the Windows shell: ${bad}` : null;
}

const spawn = (claude, args, opts) => {
  const r = spawnSync(claude[0], [...claude.slice(1), ...args], { stdio: 'inherit', windowsHide: true, shell: process.platform === 'win32' && claude.length === 1, ...opts });
  if (r.error) throw new Error(`plugin-eval: could not run ${claude[0]}: ${r.error.message}`);
  return r;
};

export function runEval({ id, out, config, yesPaid, kit = KIT, claude = ['claude'], args }) {
  if (!NAME.test(String(id))) throw new Error(`plugin-eval: a domain id is lower-case words joined by hyphens, not ${JSON.stringify(id)}`);
  const configDir = paidRunGuard({ yesPaid, config });
  const plugin = path.join(kit, 'plugins', id);
  const cases = path.join(kit, 'tools/export/evals', id);
  if (!existsSync(path.join(plugin, '.claude-plugin/plugin.json'))) throw new Error(`plugin-eval: no plugin at plugins/${id}/`);
  if (!existsSync(cases)) throw new Error(`plugin-eval: no cases at tools/export/evals/${id}/`);
  const target = path.join(out, `plugin-${id}`);
  const json = path.join(out, `${id}.json`);
  // Everything that can refuse runs before the first write.
  const call = args || EVAL_ARGS(target, json);
  checkArgs(call, EVAL_ARGS(target, json));
  const bad = shellProblem(claude, call);
  if (bad) throw new Error(bad);
  const traces = path.join(out, 'traces');
  for (const p of [target, json, traces]) if (existsSync(p)) throw new Error(`plugin-eval: ${p} holds an earlier run; give a new --out, so no paid result is overwritten`);
  mkdirSync(out, { recursive: true });
  cpSync(plugin, target, { recursive: true });
  cpSync(cases, path.join(target, 'evals'), { recursive: true });
  const r = spawn(claude, call, { env: { ...process.env, CLAUDE_CONFIG_DIR: configDir } });
  // Skills can arrive while a run goes on (a claude.ai sync): the folder is checked again, and a run that ended
  // with something loaded beside the plugin does not count.
  let voided = null;
  try { paidRunGuard({ yesPaid, config: configDir }); } catch (e) { voided = e.message; }
  const { kept, unkept } = keepTraces(json, traces);
  return { status: voided || unkept ? 1 : r.status, json, voided, kept, unkept };
}

// Every session is kept. With --keep-temp the eval leaves each run's folder (Claude Code 2.1.334: a folder
// claude-eval-XXXXXX in the temporary folder, e-XXXXXX in /tmp on macOS), holding out/trace.jsonl and, in
// config/projects/, the run's session transcripts. Each run's trace, and those transcripts when there are any,
// is copied to <traces>/<case>/<arm>-<n>/. A run whose trace is gone, was never named, sits anywhere else, or
// could not be copied, and a result that names no runs, are listed in `unkept`, and the run is not reported;
// every other run's trace is copied all the same.
const ARM = /^(with|without)$/;
const EVAL_ROOT = /^(claude-eval-|e-)/;
export function keepTraces(json, traces) {
  let result;
  try { result = JSON.parse(readFileSync(json, 'utf8')); } catch { return { kept: [], unkept: `there is no result file (${json}), so nothing says which sessions ran or where their traces are` }; }
  const kept = [];
  const lost = [];
  for (const c of result.cases || []) {
    for (const [arm, runs] of Object.entries(c.arms || {})) {
      (runs || []).forEach((run, i) => {
        const id = `${c.name}/${arm}-${i + 1}`;
        const trace = run?.tracePath;
        const root = trace ? path.dirname(path.dirname(trace)) : '';
        if (!NAME.test(String(c.name)) || !ARM.test(arm)) { lost.push(`${JSON.stringify(id)} is not a case and arm this script writes`); return; }
        if (!trace) { lost.push(run?.error ? `${id} ended with an error before it named a trace: ${run.error}` : `${id} names no trace`); return; }
        if (path.basename(trace) !== 'trace.jsonl' || path.basename(path.dirname(trace)) !== 'out' || !EVAL_ROOT.test(path.basename(root))) { lost.push(`the trace of ${id} is not in an eval run's folder: ${trace}`); return; }
        if (!existsSync(trace)) { lost.push(`the trace of ${id} is gone: ${trace}`); return; }
        const dest = path.join(traces, c.name, `${arm}-${i + 1}`);
        try {
          mkdirSync(dest, { recursive: true });
          cpSync(trace, path.join(dest, 'trace.jsonl'));
          const projects = path.join(root, 'config', 'projects');
          const transcripts = existsSync(projects);
          if (transcripts) cpSync(projects, path.join(dest, 'projects'), { recursive: true });
          kept.push({ run: id, from: root, to: dest, transcripts });
        } catch (e) { lost.push(`the trace of ${id} could not be copied: ${e.message}`); }
      });
    }
  }
  if (!kept.length && !lost.length) return { kept, unkept: `${json} names no runs, so no trace could be kept` };
  return { kept, unkept: lost.length ? lost.join('; ') : null };
}

// claude plugin eval init --bare writes evals/<case>/ only inside a plugin folder, so the scratch folder is a bare
// plugin. It calls no model, so it runs under the person's own config.
export function initBare({ name, claude = ['claude'] }) {
  if (!NAME.test(String(name))) throw new Error(`plugin-eval: a case name is lower-case words joined by hyphens, not ${JSON.stringify(name)}`);
  const call = INIT_ARGS(name);
  const bad = shellProblem(claude, call);
  if (bad) throw new Error(bad);
  const dir = mkdtempSync(path.join(os.tmpdir(), 'kit-eval-init-'));
  mkdirSync(path.join(dir, '.claude-plugin'));
  writeFileSync(path.join(dir, '.claude-plugin/plugin.json'), '{"name":"eval-template","version":"0.0.0"}\n');
  spawn(claude, call, { cwd: dir });
  return dir;
}

// One row per case: the with-arm score, the without-arm score (the with score minus the delta), and the delta;
// n/a where the result gives none. A run that stopped early says so first, so its rows are not read as complete.
export function evalRows(id, result) {
  const f = (n) => (typeof n === 'number' ? n.toFixed(2) : 'n/a');
  return [
    ...(result.partial ? [`| ${id} | partial: ${result.partialReason || 'no reason given'} | | | |`] : []),
    ...(result.cases || []).map((c) => {
      const { score, delta } = c.aggregates || {};
      return typeof delta === 'number' && typeof score === 'number'
        ? `| ${id} | ${c.name} | ${f(score)} | ${f(score - delta)} | ${delta >= 0 ? '+' : ''}${f(delta)} |`
        : `| ${id} | ${c.name} | ${f(score)} | n/a | n/a |`;
    }),
    `| ${id} | cost | $${f(result.costUsd ?? 0)} (list-price estimate) | | |`,
  ];
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const argv = process.argv.slice(2);
  const after = (flag) => { const i = argv.indexOf(flag); return i >= 0 ? argv[i + 1] : undefined; };
  const claude = scannerCommand(process.env.CLAUDE_BIN || 'claude');
  try {
    if (argv[0] === '--init-bare') {
      console.log(`template in ${initBare({ name: argv[1], claude })}`);
    } else {
      const id = argv[0];
      if (!id || id.startsWith('--') || !after('--out')) {
        console.error('usage: node tools/export/plugin-eval.mjs <id> --out <new folder> --config <folder> --yes-paid\n  (sign-in: CLAUDE_CODE_OAUTH_TOKEN from `claude setup-token`)');
        process.exit(2);
      }
      const { status, json, voided, kept, unkept } = runEval({ id, out: path.resolve(after('--out')), config: after('--config'), yesPaid: argv.includes('--yes-paid'), claude });
      const bare = kept.filter((k) => !k.transcripts).length;
      if (kept.length) console.log(`kept ${kept.length} traces in ${path.join(path.resolve(after('--out')), 'traces')}${bare ? `; ${bare} of those runs left no session transcript in its config/projects/` : ''}`);
      if (unkept) {
        console.error(`plugin-eval: the run is not reported: ${unkept}`);
        // Why the eval itself stopped, when it says so, is printed all the same.
        let result = null;
        try { result = JSON.parse(readFileSync(json, 'utf8')); } catch { /* no result file: unkept says so */ }
        if (result?.partial) console.error(`plugin-eval: the eval stopped early: ${result.partialReason || 'no reason given'}`);
      }
      if (voided) console.error(`plugin-eval: the run does not count: after it, ${voided}`);
      else if (!unkept && existsSync(json)) for (const row of evalRows(id, JSON.parse(readFileSync(json, 'utf8')))) console.log(row);
      process.exit(status ?? 1);
    }
  } catch (e) { console.error(e.message); process.exit(2); }
}
