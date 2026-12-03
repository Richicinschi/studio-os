// A stand-in for `claude` in the light-path run's tests: it never calls a model. FAKE_SCRIPT names a JSON file:
// { "drill": [reply, ...], "fresh": [...], "persona": [...] }, each reply { "result": text, "note": file name to
// write into the setup's handoffs/ first }; {{setup}} in a drill's text becomes the setup folder it was given. A call takes the next reply of its kind (the last one again when
// the list is used up): a call in a folder named setup is the fresh session, in one named persona the persona,
// any other the drill. Each call is logged to FAKE_SCRIPT + '.log', one JSON line: its kind, arguments,
// folder, input and CLAUDE_CONFIG_DIR.
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
if (args[0] === '--version') { console.log('9.9.9 (Claude Code)'); process.exit(0); }
const scriptFile = process.env.FAKE_SCRIPT;
const script = JSON.parse(readFileSync(scriptFile, 'utf8'));
const cwd = process.cwd();
const kind = path.basename(cwd) === 'setup' ? 'fresh' : path.basename(cwd) === 'persona' ? 'persona' : 'drill';
const stateFile = `${scriptFile}.state`;
const state = existsSync(stateFile) ? JSON.parse(readFileSync(stateFile, 'utf8')) : {};
const n = state[kind] || 0;
state[kind] = n + 1;
writeFileSync(stateFile, JSON.stringify(state));
const list = script[kind] || [{ result: 'Not sure' }];
const reply = list[Math.min(n, list.length - 1)];
const input = readFileSync(0, 'utf8');
appendFileSync(`${scriptFile}.log`, `${JSON.stringify({ kind, args, cwd, input, config: process.env.CLAUDE_CONFIG_DIR })}\n`);
const added = args.includes('--add-dir') ? args[args.indexOf('--add-dir') + 1] : null;
if (reply.note && added) {
  mkdirSync(path.join(added, 'handoffs'), { recursive: true });
  writeFileSync(path.join(added, 'handoffs', reply.note), '# Done\n');
}
// A skill that arrives in the config folder during the run, as a claude.ai account's sync would bring one.
if (reply.sync) mkdirSync(path.join(process.env.CLAUDE_CONFIG_DIR, 'skills', 'synced'), { recursive: true });
if (reply.fail) { console.log(JSON.stringify({ type: 'result', is_error: true, result: reply.fail })); process.exit(1); }
console.log(JSON.stringify({
  type: 'result', is_error: false, result: added ? reply.result.replaceAll('{{setup}}', added) : reply.result, session_id: 'session-1', duration_ms: 2000,
  usage: { input_tokens: 3, cache_creation_input_tokens: 100, cache_read_input_tokens: 1000, output_tokens: 50 },
}));
