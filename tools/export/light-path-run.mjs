// tools/export/light-path-run.mjs
// Public issue #32, second half: one scripted run of the drill's short path ("Start with continuity") per
// release, played by the invented persona in tools/export/personas/light-path.md. It calls the model, so it
// costs money: it starts only through paidRunGuard (--yes-paid, and a config folder of its own).
//   node tools/export/light-path-run.mjs --kit <kit clone> --out <folder> --config <folder> --yes-paid
//     [--model sonnet] [--max-calls 40] [--lists <folder holding privacy.local.txt and owner.local.txt>]
// In --out, outside every repository and below no instruction file, it clones the kit into kit/, makes an
// empty setup/, and talks to the drill: each call is `claude -p --output-format json`, the first in kit/ with
// setup/ added, each later one resuming that conversation, the message on its input. Each reply gets the
// persona's fixed answer; a `!` command handed over gets the persona's command answer and is listed as not
// run; a call playing the persona answers only when nothing fits. Once a dated note is in setup/handoffs/
// and the drill asks for "where did we stop?", a fresh call in setup/ asks it; the run stops when that answer
// names the note (that it also gives the note's first step is not checked), and passes only if the drill also
// asked the scanner card's install question, which the persona answers with the card's by-hand option. At most
// --max-calls calls in all, each with --max-budget-usd 1, --setting-sources project, --strict-mcp-config,
// the model (sonnet unless --model says otherwise), and the config folder's settings.json passed with
// --settings, since project-only settings read no user settings. After the run the guard runs again, and a
// refusal (a skill synced into the config folder meanwhile) voids the run. It prints a row for docs/trials.md,
// the run's folder written <run> and the config folder <config>, after the kit's privacy gate.
// CLAUDE_BIN names the program to run in place of `claude`; a .js or .mjs file runs with this Node. On
// Windows, without it, the program an npm claude.cmd names is run, since a .cmd needs a shell.
// Exit 0 when it passed; 1 when it stopped, failed (the note named, the scanner's install question never
// asked), was void, or the gate held the row back; 2 on a refusal or bad input, with no call made.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { paidRunGuard } from './paid-run.mjs';
import { gateNotes } from './gates.mjs';
import { loadDenyList, loadOwnerName } from './rules.mjs';

const KIT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const PERSONA = path.join(KIT, 'tools/export/personas/light-path.md');
export const MAX_CALLS = 40;
export const PER_CALL = ['--max-budget-usd', '1', '--setting-sources', 'project', '--strict-mcp-config'];
const PROOF = 'where did we stop?';

export class Refusal extends Error {}

// The persona file: its role, first message, command answer and the answers by pattern.
export function readPersona(file = PERSONA) {
  const text = readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const section = (name) => (text.split(`\n## ${name}\n`)[1] || '').split('\n## ')[0].trim();
  const answers = section('Answers').split('\n').map((l) => l.match(/^\|\s*`(.+)`\s*\|\s*(.*?)\s*\|\s*$/)).filter(Boolean)
    .map(([, pattern, answer]) => ({ pattern: new RegExp(pattern, 'i'), answer }));
  const persona = { role: section('Role'), first: section('First message'), command: section('Commands'), answers };
  if (!persona.role || !persona.first || !persona.command || !answers.length) throw new Refusal(`${file}: it needs a Role, a First message, Commands and Answers`);
  return persona;
}

// The `!` commands a reply hands over: `! cmd` in backticks, or a line that starts with `! `.
export function handedCommands(reply) {
  const found = [...reply.matchAll(/`!\s*([^`\n]+)`/g), ...reply.matchAll(/^\s*!\s+(\S.*)$/gm)].map((m) => m[1].trim());
  return [...new Set(found)];
}

// The persona's fixed answer to a reply, or null when none fits. The reply's questions (each sentence that
// ends in a question mark) are matched first, then the whole reply, so a statement such as "the setup folder
// is empty" never answers the question asked beside it.
export function fixedAnswer(persona, reply, setup) {
  const fill = (s) => s.replaceAll('{{setup}}', setup);
  if (handedCommands(reply).length) return fill(persona.command);
  const hit = [questionsIn(reply), reply].map((text) => persona.answers.find((a) => a.pattern.test(text))).find(Boolean);
  return hit ? fill(hit.answer) : null;
}

// A reply's questions, one per line: its sentences that end in a question mark (closing Markdown after it
// allowed). A sentence ends at . ! or ? (closing Markdown allowed), then space and a capital, a digit or
// opening Markdown, or at a line break; so a version (v2.13.6), a file name (inventory.md) or "e.g." stays
// inside its sentence.
export const questionsIn = (reply) => reply.split(/(?<=[.!?][*_`"')\]]*)\s+(?=[A-Z0-9*_`"(\[])|\n+/)
  .filter((s) => /\?[*_`"')\]]*\s*$/.test(s)).join('\n');

// The scanner card's install question ("Install SkillSpector now?"). A run passes only if the drill asked it:
// run 13's drill skipped it and chose for the adopter, and its pass did not show that gate. Asked means a
// question about installing it, in a reply that offers at least two options, numbered or bulleted as the card
// lists them, one of them the card's by-hand one; a mention that ends in "OK?" after the drill has chosen does
// not count, nor does a by-hand line beside an unrelated list. An option is a list line with words on it,
// outside a code block.
export const SCANNER_ASK = /install skillspector|install the scanner/i;
const optionLines = (reply) => reply.replace(/^[ \t]*```[\s\S]*?^[ \t]*```/gm, '').match(/^[ \t]*(?:\d+\.|[-*+])[ \t]+.*[A-Za-z].*$/gm) || [];
export const asksScanner = (reply) => {
  const options = optionLines(reply);
  return SCANNER_ASK.test(questionsIn(reply)) && options.length >= 2 && options.some((o) => /by hand|not allowed to install/i.test(o));
};

// The drill asks for the proof once a dated note is written; before that, the same words only describe the path.
export const asksForProof = (reply, setup) => notesIn(setup).length > 0 && /where (did )?we stop|where (you|we) stopped/i.test(reply);

// The dated note in setup/handoffs/ the fresh session names, or null. That the answer also gives the note's
// first step is not checked here: the row says only which note it named.
export const namedNote = (answer, setup) => notesIn(setup).find((f) => answer.includes(f)) || null;

// The row's system cell. A WSL 2 kernel's version has four dotted numbers before -microsoft-standard-WSL2,
// which the privacy gate cannot tell from an IP, so it holds the row back; only the first three numbers are kept.
export const systemCell = (type = os.type(), release = os.release()) => `${type} ${release.replace(/^(\d+\.\d+\.\d+)(?:\.\d+)+/, '$1')}`;

// The program to start, without a shell: CLAUDE_BIN, else claude on the PATH. On Windows an npm install puts
// a claude.cmd there, which cannot be started without a shell, so the program it names is started instead.
export function claudeCommand(env = process.env, platform = process.platform) {
  let bin = env.CLAUDE_BIN || 'claude';
  if (!env.CLAUDE_BIN && platform === 'win32') {
    for (const dir of (env.PATH || env.Path || '').split(path.delimiter).filter(Boolean)) {
      if (existsSync(path.join(dir, 'claude.exe'))) { bin = path.join(dir, 'claude.exe'); break; }
      const shim = path.join(dir, 'claude.cmd');
      if (!existsSync(shim)) continue;
      const named = readFileSync(shim, 'utf8').match(/"%dp0%\\([^"]+\.(?:exe|[cm]?js))"/i);
      if (named) { bin = path.join(dir, named[1]); break; }
    }
  }
  if (/\.cmd$|\.bat$/i.test(bin)) throw new Refusal(`${bin} cannot be started without a shell: set CLAUDE_BIN to the program it runs`);
  return /\.[cm]?js$/.test(bin) ? [process.execPath, [bin]] : [bin, []];
}

const inRepository = (dir) => {
  const r = spawnSync('git', ['-C', dir, 'rev-parse', '--is-inside-work-tree'], { encoding: 'utf8' });
  return r.status === 0 && r.stdout.trim() === 'true';
};

// An instruction file in a folder above the run would load into every call beside what the run tests.
const INSTRUCTIONS = ['CLAUDE.md', 'CLAUDE.local.md', 'AGENTS.md'];
function instructionsAbove(dir) {
  const found = [];
  for (let d = path.dirname(dir); ; d = path.dirname(d)) {
    for (const f of INSTRUCTIONS) if (existsSync(path.join(d, f))) found.push(path.join(d, f));
    if (path.dirname(d) === d) return found;
  }
}

// A dated note, as cards/handoff.md names them: YYYY-MM-DD-<topic>.md.
const NOTE = /^\d{4}-\d{2}-\d{2}-.+\.md$/;
const notesIn = (setup) => (existsSync(path.join(setup, 'handoffs')) ? readdirSync(path.join(setup, 'handoffs')).filter((f) => NOTE.test(f)) : []);

export function runLightPath({ kit, out, config, yesPaid, model = 'sonnet', maxCalls = MAX_CALLS, lists = path.join(KIT, 'tools/export'), persona = readPersona(), now = () => new Date() } = {}) {
  // Everything that can refuse runs before the first call, and before anything is written.
  const configDir = (() => { try { return paidRunGuard({ yesPaid, config }); } catch (e) { throw new Refusal(e.message); } })();
  if (!kit || !existsSync(path.join(kit, '.claude/skills/drill-to-adopt/SKILL.md'))) throw new Refusal('--kit is not a kit: it has no .claude/skills/drill-to-adopt/SKILL.md');
  if (!out) throw new Refusal('pass --out <folder>, outside every repository');
  if (!Number.isInteger(maxCalls) || maxCalls < 2 || maxCalls > MAX_CALLS) throw new Refusal(`--max-calls is a whole number from 2 to ${MAX_CALLS}`);
  if (!/^[\w.-]+$/.test(model)) throw new Refusal(`--model is a model name, not "${model}"`);
  const root = path.resolve(out);
  let near = root;
  while (!existsSync(near)) near = path.dirname(near);
  if (inRepository(near)) throw new Refusal(`${root} is inside a git repository: a run starts outside every repository, so no project settings load`);
  const above = instructionsAbove(root);
  if (above.length) throw new Refusal(`${above.join(', ')} would load into every call: start the run in a folder with no instruction file above it`);
  if (existsSync(root) && readdirSync(root).length) throw new Refusal(`${root} is not empty: give each run a folder of its own`);
  let deny;
  try { deny = [loadOwnerName(path.join(lists, 'owner.local.txt')), ...loadDenyList(path.join(lists, 'privacy.local.txt'))].filter(Boolean); } catch (e) { throw new Refusal(`the privacy gate's lists: ${e.message}`); }
  const [bin, pre] = claudeCommand();
  const env = { ...process.env, CLAUDE_CONFIG_DIR: configDir };
  const run = (args, opts) => spawnSync(bin, [...pre, ...args], { encoding: 'utf8', env, windowsHide: true, maxBuffer: 64 * 1024 * 1024, ...opts });
  const probe = run(['--version']);
  if (probe.error || probe.status !== 0) throw new Refusal(`${bin} --version did not run (${probe.error?.code || `exit ${probe.status}`}): set CLAUDE_BIN to Claude Code's program`);
  const version = probe.stdout.trim().split(/\s+/)[0] || 'not recorded';

  mkdirSync(root, { recursive: true });
  const kitDir = path.join(root, 'kit');
  const setup = path.join(root, 'setup');
  const side = path.join(root, 'persona');
  const cloned = spawnSync('git', ['clone', '--quiet', '--no-hardlinks', path.resolve(kit), kitDir], { encoding: 'utf8' });
  if (cloned.status !== 0) throw new Refusal(`the kit could not be cloned: ${(cloned.stderr || '').trim()}`);
  mkdirSync(setup);
  mkdirSync(side);
  // --setting-sources project reads no user settings, the config folder's included, so its settings file,
  // which keeps every transcript, is passed to each call.
  const perCall = [...PER_CALL, '--settings', path.join(configDir, 'settings.json'), '--model', model];

  const usage = { cacheWrite: 0, cacheRead: 0, input: 0, output: 0, seconds: 0 };
  const counts = { drill: 0, persona: 0, fresh: 0 };
  const notRun = [];
  const started = now();
  let calls = 0;
  let result = null;
  // One model call: its JSON reply, or null with the reason the run stops.
  const call = (kind, args, message, cwd) => {
    if (calls >= maxCalls) { result = 'stopped: call limit'; return null; }
    const r = run(['-p', '--output-format', 'json', ...perCall, ...args], { cwd, input: message });
    if (r.error) { result = `stopped: ${kind} call could not start (${r.error.code})`; return null; }
    calls += 1;
    counts[kind] += 1;
    let json;
    try { json = JSON.parse(r.stdout); } catch { json = null; }
    if (r.status !== 0 || !json || json.is_error) { result = `stopped: call ${calls} (${kind}) failed${json?.result ? `: ${String(json.result).slice(0, 120)}` : ''}`; return null; }
    const u = json.usage || {};
    usage.cacheWrite += u.cache_creation_input_tokens || 0;
    usage.cacheRead += u.cache_read_input_tokens || 0;
    usage.input += u.input_tokens || 0;
    usage.output += u.output_tokens || 0;
    usage.seconds += (json.duration_ms || 0) / 1000;
    return json;
  };

  const first = persona.first.replaceAll('{{setup}}', setup);
  let reply = call('drill', ['--permission-mode', 'acceptEdits', '--add-dir', setup], first, kitDir);
  const session = reply?.session_id;
  let scannerAsked = false;
  while (reply) {
    const text = String(reply.result || '');
    for (const c of handedCommands(text)) if (!notRun.includes(c)) notRun.push(c);
    if (asksScanner(text)) scannerAsked = true;
    let answer;
    if (asksForProof(text, setup)) {
      const fresh = call('fresh', [], PROOF, setup);
      if (!fresh) break;
      const note = namedNote(String(fresh.result || ''), setup);
      if (note) {
        result = scannerAsked ? `passed: the fresh session named handoffs/${note}; the scanner's install question was asked`
          : `failed: the fresh session named handoffs/${note}, but the drill never asked the scanner's install question`;
        break;
      }
      answer = `The fresh session answered: ${String(fresh.result || '').trim()}`;
    } else {
      answer = fixedAnswer(persona, text, setup);
      if (answer === null) {
        const played = call('persona', [], `${persona.role}\n\nThe assistant you are adopting a kit with just wrote:\n\n${text}\n\nAnswer it as this person, in one line.`, side);
        if (!played) break;
        answer = String(played.result || 'Not sure').trim() || 'Not sure';
      }
    }
    reply = call('drill', ['--permission-mode', 'acceptEdits', '--add-dir', setup, '--resume', session], answer, kitDir);
  }
  // A skill synced into the config folder during the run, or any other change the guard refuses, voids it.
  try { paidRunGuard({ yesPaid, config: configDir }); } catch (e) { result = `void: after the run, ${e.message}`; }
  const minutes = Math.round((now() - started) / 60000);
  const date = started.toISOString().slice(0, 10);
  const verdict = result.split(':')[0];
  // The run's own folder is the same on no two machines and may sit in a home folder: it is written <run>.
  const local = (s) => [[root, '<run>'], [configDir, '<config>']].reduce((t, [p, as]) => t.split(p).join(as).split(p.split(path.sep).join('/')).join(as), s);
  const plural = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;
  const lines = [
    `| The light path, scripted (\`tools/export/light-path-run.mjs\`), ${model}: ${verdict}, ${plural(calls, 'call')}, about ${plural(minutes, 'minute')} | ${systemCell()} | ${version} | ${process.versions.node} | ${date} | Light-path runs, below |`,
    `- Result: ${local(result)}.`,
    `- Calls: ${calls} of at most ${maxCalls}: ${counts.drill} to the drill, ${counts.persona} playing the persona, ${counts.fresh} fresh session; Claude Code's own durations add up to ${Math.round(usage.seconds)} seconds.`,
    `- Tokens: ${usage.cacheWrite} written to the prompt cache, ${usage.cacheRead} read from it, ${usage.input} sent uncached, ${usage.output} written by the model.`,
    `- Not run: ${notRun.length ? notRun.map((c) => `\`${local(c)}\``).join(', ') : 'no command was handed over'}.`,
  ];
  const text = lines.join('\n');
  writeFileSync(path.join(root, 'row.md'), `${text}\n`);
  const findings = gateNotes([text], deny);
  return { passed: verdict === 'passed', result, calls, counts, usage, notRun, row: text, findings, root };
}

function main(argv) {
  const opts = { yesPaid: false };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--yes-paid') opts.yesPaid = true;
    else if (['--kit', '--out', '--config', '--model', '--max-calls', '--lists'].includes(a) && argv[i + 1] !== undefined) {
      const v = argv[i += 1];
      opts[{ '--max-calls': 'maxCalls' }[a] || a.slice(2)] = a === '--max-calls' ? Number(v) : v;
    } else throw new Refusal(`unknown or empty option: ${a}`);
  }
  const r = runLightPath(opts);
  if (r.findings.length) {
    console.error(`the row is not printed: the privacy gate found ${r.findings.join('; ')} (it is in ${path.join(r.root, 'row.md')}, on this machine only)`);
    return 1;
  }
  console.log(r.row);
  return r.passed ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (e) {
    console.error(`error: ${e.message}`);
    process.exitCode = e instanceof Refusal ? 2 : 1;
  }
}
