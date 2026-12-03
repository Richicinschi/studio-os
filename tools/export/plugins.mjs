// tools/export/plugins.mjs
// Each shipped domain as a Claude Code plugin (public issue #27): plugins/<id>/ holds the pack's files, byte
// copies placed as vet-and-adopt places a domain (placement.mjs), plus a generated .claude-plugin/plugin.json
// and README.md; .claude-plugin/marketplace.json at the kit's root lists them as the marketplace studio-os.
// The export builds them in its staging copy, so every gate reads them. Only domains become plugins; core
// skills, kit skills, agents from catalog/agents and cards never do.
//
// A plugin's version comes from the last release (tools/export/state.json, "plugins"): a release gives a
// plugin whose files changed the release's version and keeps the last version of one that did not; a dry run
// writes the last release's version, or 0.0.0 for a plugin never released, so a dry run never invents one.
// The hash covers the plugin's files with plugin.json read without its version; the card is not in it.
//
//   node tools/export/plugins.mjs --validate <kit>   runs `claude plugin validate --profile directory` on
//   each plugin and `claude plugin validate` on the marketplace; exit 1 on any refusal. A release step, not
//   part of npm test.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseFrontmatter } from './frontmatter.mjs';
import { placement } from './placement.mjs';
import { scanLineAsChange } from './item-hash.mjs';
import { shebangFiles } from './gates.mjs';
import { KIT_MARKETPLACE, SNAPSHOT_MARKETPLACE } from '../installed.mjs';

// The kit's own marketplace, at its root, for `claude plugin validate`; never installed from. A person
// installs from the snapshot's marketplace, SNAPSHOT_MARKETPLACE, a name this one never takes.
export const MARKETPLACE = KIT_MARKETPLACE;
const AUTHOR = { name: 'Studio OS' };
const PUBLIC = 'https://github.com/Richicinschi/studio-os/blob/main/';
const TRIAGE = `${PUBLIC}tools/export/scan-triage.md`;

const walk = (root, rel) => readdirSync(path.join(root, rel), { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? walk(root, `${rel}/${e.name}`) : [`${rel}/${e.name}`])).sort();

export function pluginVersion({ hash, last, release }) {
  if (release) return last && last.hash === hash ? last.version : release;
  return last ? last.version : '0.0.0';
}

// Over every file of the plugin, by its path inside the plugin; plugin.json without its version, and the README's
// scan line reduced as the changelog reduces it (item-hash.mjs), so a re-scan that finds the same changes nothing.
function pluginHash(stage, root, files) {
  const h = createHash('sha256');
  for (const f of files) {
    const rel = f.slice(root.length + 1);
    let data = readFileSync(path.join(stage, f));
    if (rel === '.claude-plugin/plugin.json') { const pj = JSON.parse(data); delete pj.version; data = Buffer.from(JSON.stringify(pj)); }
    if (rel === 'README.md') data = Buffer.from(scanLineAsChange(data.toString('utf8')));
    h.update(`${rel}\0${data.length}\0`).update(data);
  }
  return h.digest('hex').slice(0, 16);
}

// A SOURCE.md line as the plugin's README carries it: a link to the kit's root goes to the public repository,
// and a link into the pack goes where the pack's folder sits in the plugin.
const sourceLine = (line, id) => line.replaceAll('](../../../', `](${PUBLIC}`).replace(/\]\((?!https?:)([^)]+)\)/g, `](skills/${id}/$1)`);

// The scripts a domain ships, by the rule the card check holds each card to (card-tokens.mjs): a file ending in
// .mjs, .cjs, .js, .py or .sh, or starting with #!. Paths are relative to the pack's folder.
export function packScripts(root, id) {
  const rel = `catalog/packs/${id}`;
  const all = walk(root, rel).map((f) => f.slice(rel.length + 1));
  const byName = all.filter((r) => /\.(?:mjs|cjs|js|py|sh)$/.test(r));
  const byShebang = shebangFiles(root, [rel]).map((f) => f.slice(rel.length + 1));
  return [...new Set([...byName, ...byShebang])].sort();
}

// Two tripwires over a script's text, comments included, so a false hit only asks for a sentence. NETWORK: a
// call that reaches the network, or a program or package that does. STARTS: a script that starts another
// program. A URL that is only text (an id, an example) and a RegExp's .exec( are neither.
export const NETWORK = new RegExp([
  String.raw`\bfetch\s*\(`, String.raw`\burlopen\(`, String.raw`\bsendBeacon\b`, String.raw`\bnew\s+(?:WebSocket|XMLHttpRequest)\b`,
  String.raw`\b(?:https?|net|tls)\.(?:get|request|connect|createConnection)\(`,
  String.raw`['"](?:node:)?(?:https?|net|tls|dgram|dns)['"]`,
  String.raw`^\s*(?:import|from)\s+(?:urllib|requests|httpx|aiohttp|socket|http\.client|smtplib|ftplib|sentry_sdk|boto3|websockets|paramiko)\b`,
  String.raw`\b(?:axios|undici|got)\b\s*[.(]`,
  String.raw`\b(?:curl|wget|docker|npx|gcloud|gsutil|ssh|scp|rsync)\s`,
  String.raw`['"](?:curl|wget|docker|npx|gcloud|gsutil|git|ssh|scp|rsync|pip3?|npm|pnpm|yarn|firebase)['"]`,
  String.raw`\b(?:pip3?|npm|pnpm|yarn)\s+(?:install|add|i)\b`, String.raw`\bgit\s+clone\b`,
].join('|'), 'm');
export const STARTS = /child_process|\bsubprocess\b|\bos\.system\(|\bspawn(?:Sync)?\(|\bexecFile(?:Sync)?\(|\bexecSync\(/;
const LOCAL = 'local';
const LOCAL_LINE = 'Read and write local files only, with no network and no other program started';

// The plugin directory asks a README to say everything the plugin runs, sends or fetches. Every script a domain
// ships has an entry in tools/export/plugin-runs.json, keyed <id>/<path in the pack>, read by a person: a
// sentence for what it runs, sends or fetches, or "local" for one that reads and writes local files only. The
// build stops on a script with no entry, an entry for no script, and "local" on a script a tripwire reads as
// reaching the network or starting a program.
function runsSection(stage, id, runs) {
  const scripts = packScripts(stage, id);
  const runsFile = 'tools/export/plugin-runs.json';
  for (const key of Object.keys(runs).filter((k) => k.startsWith(`${id}/`)))
    if (!scripts.includes(key.slice(id.length + 1))) throw new Error(`plugins: ${runsFile}: ${key} names no script the domain ships`);
  if (!scripts.length) return ['## What it runs', '', 'It ships no scripts: its skills are text Claude reads. A command they lead Claude to run goes through your Claude Code permission settings, as any other command does.', ''];
  for (const r of scripts) {
    const where = `catalog/packs/${id}/${r}`;
    // Placement ships only the pack's skills, stubs and agents, so a script anywhere else would be listed but not installed.
    if (!r.startsWith('skills/')) throw new Error(`plugins: ${where}: a script outside skills/ does not ship in the plugin`);
    const entry = runs[`${id}/${r}`];
    if (typeof entry !== 'string' || !entry.trim()) throw new Error(`plugins: ${where}: ${id}/${r} has no entry in ${runsFile}; write what it runs, sends or fetches, or "${LOCAL}"`);
    if (entry === LOCAL) {
      const text = readFileSync(path.join(stage, where), 'utf8');
      if (NETWORK.test(text)) throw new Error(`plugins: ${where}: ${runsFile} says "${LOCAL}", but it reads as reaching the network; write what it sends or fetches`);
      if (STARTS.test(text)) throw new Error(`plugins: ${where}: ${runsFile} says "${LOCAL}", but it starts another program; write which`);
    }
  }
  const at = (r) => `\`skills/${id}/${r}\``;
  const told = scripts.filter((r) => runs[`${id}/${r}`] !== LOCAL);
  const local = scripts.filter((r) => runs[`${id}/${r}`] === LOCAL);
  return ['## What it runs', '',
    `It ships ${scripts.length} ${scripts.length === 1 ? 'script. It does not run on its own: it runs' : 'scripts. None runs on its own: each runs'} when you or Claude start it, or, for a template, as part of your project once you copy it in. Claude's starts go through your Claude Code permission settings, as any other command does.`, '',
    ...told.map((r) => `- ${at(r)}: ${runs[`${id}/${r}`]}`),
    ...(local.length ? [`- ${LOCAL_LINE}: ${local.map(at).join(', ')}.`] : []), ''];
}

// "None runs on its own" holds only while no Markdown file in a plugin runs a command as it loads (a !`...` line).
function refuseLoadCommands(stage, root) {
  for (const f of walk(stage, root).filter((x) => x.endsWith('.md')))
    if (/(?:^|\s)!`[^`\n]+`/m.test(readFileSync(path.join(stage, f), 'utf8'))) throw new Error(`plugins: ${f}: a !\`...\` line runs a command when the skill loads; the README says nothing runs on its own`);
}

function readme(id, desc, source, parts, runs) {
  const line = (label) => source.split(/\r?\n/).find((l) => l.startsWith(`- **${label}:**`));
  const licence = line('Licence');
  // plugin.json says MIT for every plugin, so a pack under any other licence stops the build.
  if (!licence || !licence.includes('MIT, the kit\'s own [LICENSE]')) throw new Error(`plugins: catalog/packs/${id}/SOURCE.md: its Licence line is not the kit's MIT; plugin.json cannot say MIT`);
  const scan = line('Last scan');
  const list = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts[0];
  return [`# ${id}`, '', desc, '',
    `One domain of Studio OS as a Claude Code plugin: ${list}, byte for byte as the kit ships them in \`catalog/packs/${id}/\`. In a plugin every name starts with \`${id}:\`.`, '',
    ...runs,
    '## Scan', '', scan ? sourceLine(scan, id) : '- **Last scan:** none recorded', '',
    `The scan was made on the kit's copy of this domain, and its findings are read in the [scan triage](${TRIAGE}). Scan the copy you install as well, with the kit's \`vet-and-adopt\` skill, before you use it.`, '',
    '## Install', '',
    `Install it as the domain card in the kit, \`cards/pack-${id}.md\`, says. A plugin from a marketplace added from a folder loads from that folder at every session start, so the card has the kit's \`tools/plugin-snapshot.mjs\` write this plugin into a snapshot in your setup after your scan, only if its files are unchanged since a check made before the scan, and adds the marketplace \`${SNAPSHOT_MARKETPLACE}\` from that snapshot, never from GitHub or from the kit folder itself, where a later \`git pull\` would change it unscanned. The card also has the check and the undo.`, '',
    '## Licence', '', sourceLine(licence, id), ''].join('\n');
}

export function buildPlugins(stage, { release, last = {} } = {}) {
  rmSync(path.join(stage, 'plugins'), { recursive: true, force: true });
  const packsDir = path.join(stage, 'catalog/packs');
  const ids = existsSync(packsDir) ? readdirSync(packsDir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort() : [];
  const plugins = [];
  const entries = [];
  const runsFile = path.join(stage, 'tools/export/plugin-runs.json');
  let runs = {};
  if (existsSync(runsFile)) {
    try { runs = JSON.parse(readFileSync(runsFile, 'utf8')); } catch (e) { throw new Error(`plugins: tools/export/plugin-runs.json is not JSON: ${e.message}`); }
  }
  // An entry for a domain withheld from this export stays: it ships again when the domain does.
  for (const key of Object.keys(runs)) if (!/^[a-z0-9-]+\/.+/.test(key)) throw new Error(`plugins: tools/export/plugin-runs.json: ${key} is not <domain id>/<path in the pack>`);
  for (const id of ids) {
    const root = `plugins/${id}`;
    const placed = placement('pack', id, stage);
    for (const [from, to] of placed) {
      const dst = path.join(stage, root, to);
      mkdirSync(path.dirname(dst), { recursive: true });
      cpSync(path.join(stage, from), dst, { recursive: true });
    }
    const desc = String(parseFrontmatter(readFileSync(path.join(packsDir, id, 'SKILL.md'), 'utf8')).data?.description ?? '');
    const source = path.join(packsDir, id, 'SOURCE.md');
    const n = (re) => placed.filter(([from]) => re.test(from)).length;
    const parts = ['its entry skill', n(/\/skills$/) && 'its skills', n(/\/stubs\//) && (n(/\/stubs\//) === 1 ? 'its stub' : 'its stubs'),
      n(/\/agents\//) && (n(/\/agents\//) === 1 ? 'its agent' : 'its agents')].filter(Boolean);
    refuseLoadCommands(stage, root);
    writeFileSync(path.join(stage, root, 'README.md'), readme(id, desc, existsSync(source) ? readFileSync(source, 'utf8') : '', parts, runsSection(stage, id, runs)));
    const manifest = { name: id, version: '0.0.0', description: desc, license: 'MIT', author: AUTHOR };
    mkdirSync(path.join(stage, root, '.claude-plugin'), { recursive: true });
    const pj = path.join(stage, root, '.claude-plugin/plugin.json');
    writeFileSync(pj, `${JSON.stringify(manifest, null, 2)}\n`);
    const files = walk(stage, root);
    const hash = pluginHash(stage, root, files);
    const version = pluginVersion({ hash, last: last[id], release });
    writeFileSync(pj, `${JSON.stringify({ ...manifest, version }, null, 2)}\n`);
    plugins.push({ id, version, hash, files });
    entries.push({ name: id, source: `./plugins/${id}`, description: desc });
  }
  const marketplace = { name: MARKETPLACE, owner: AUTHOR, description: 'The domains of Studio OS, one Claude Code plugin each. Never add it from this folder: a domain card installs its plugin from a snapshot that tools/plugin-snapshot.mjs writes after your scan.', plugins: entries };
  rmSync(path.join(stage, '.claude-plugin'), { recursive: true, force: true });
  if (ids.length) {
    mkdirSync(path.join(stage, '.claude-plugin'), { recursive: true });
    writeFileSync(path.join(stage, '.claude-plugin/marketplace.json'), `${JSON.stringify(marketplace, null, 2)}\n`);
  }
  return { marketplace, plugins };
}

// The plugin directory's own checks on each plugin (--profile directory), and the manifest check on the
// marketplace. Needs `claude` on the PATH; on Windows that is a .cmd shim, which only a shell finds, so each
// argument is quoted for it.
export function validatePlugins(kit, { claude = 'claude', log = console.log } = {}) {
  const targets = [...(existsSync(path.join(kit, 'plugins')) ? readdirSync(path.join(kit, 'plugins')).sort().map((id) => path.join(kit, 'plugins', id)) : []), kit];
  const shell = process.platform === 'win32';
  let refused = 0;
  for (const t of targets.filter((x) => statSync(x).isDirectory())) {
    const args = t === kit ? ['plugin', 'validate', t] : ['plugin', 'validate', '--profile', 'directory', t];
    const r = spawnSync(claude, shell ? args.map((a) => `"${a}"`) : args, { encoding: 'utf8', shell });
    const ok = r.status === 0;
    if (!ok) refused++;
    log(`${ok ? '✔ Validation passed' : `✘ refused (exit ${r.status ?? r.error?.code})`}: ${path.relative(kit, t) || '.claude-plugin/marketplace.json'}`);
    if (!ok) log(`${r.stdout || ''}${r.stderr || ''}`.trim());
  }
  return refused ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [flag, kit] = process.argv.slice(2);
  if (flag !== '--validate' || !kit) { console.error('usage: node tools/export/plugins.mjs --validate <kit>'); process.exit(2); }
  process.exit(validatePlugins(path.resolve(kit)));
}
