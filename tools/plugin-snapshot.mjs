// tools/plugin-snapshot.mjs
// The folder a domain's Claude Code plugin installs from (public issue #27). A plugin from a marketplace
// added from a folder loads from that folder at every session start (docs/facts.md), so the plugin never
// comes from the kit folder, where a later `git pull` would change it unscanned: this tool writes it into
// the setup's snapshot, <setup>/adoption/plugins/. Run from the kit's folder:
//   node tools/plugin-snapshot.mjs <kit> <setup> <id>                       check, show, print a hash
//   node tools/plugin-snapshot.mjs <kit> <setup> <id> --yes --expect <hash>  write it
//   node tools/plugin-snapshot.mjs --remove <setup> <id> [--yes]
// It checks the kit's plugins/<id>/ file by file against the pack, catalog/packs/<id>/, placed as
// vet-and-adopt places a domain (placement.mjs): every placed file must be there and byte-equal to the pack's
// copy, and nothing else may be, but the plugin's README.md (not copied) and its .claude-plugin/plugin.json,
// which may hold only name (the id), version (x.y.z), description (the pack entry's), license and author
// (a name only). A link inside the plugin or the pack or on the way to them, a folder or file named like a
// folder the pinned scanner never walks (__pycache__, node_modules, .venv, venv, .tox, .pytest_cache), a .git or a
// .DS_Store, or two pack files placed on one path (letter case and Unicode form aside), stops it. What the
// scanner itself reads only in part (its size and count limits) is the scan's to report, not this tool's.
// Without --yes it prints the SHA-256 of what it would write. The domain card runs it before the scan and writes
// with --yes --expect <that hash> after it: the write refuses unless the files are still those checked before
// the scan. A change made during the scan and undone before the write is not seen.
// The write puts the pack's bytes, never the plugin's, and the checked plugin.json into the staging folder
// <setup>/adoption/plugins/.next/<id>/, moves it into place as <setup>/adoption/plugins/plugins/<id>/ (an
// older copy of it is removed, nothing else is touched), and writes .claude-plugin/marketplace.json, the
// marketplace my-studio-os (never the kit's own name, studio-os, which it refuses, and a snapshot under any
// other name it refuses too), listing only the plugin folders the snapshot holds, each as {name, source:
// "./plugins/<name>", description}. Every other folder listed is checked for the same shape first (its root
// entries, its plugin.json); a broken one stops it before any write. No path it writes through may be a link.
// A .gitignore of `*`, written again on every write, keeps the snapshot, its staging folder included, out of a
// setup that is a git repository, so a pull or a checkout there never changes a live plugin (files the setup
// already tracks stay tracked). A run stopped between its two renames leaves the plugin's folder missing:
// running it again puts it back, and --remove takes the domain out of the listing even then. --remove takes
// one domain's folder out and writes the marketplace again from what is left. Without --yes either form writes nothing.
// Exit 0 when done or shown; 1 when it refuses; 2 on bad input or an error.
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseFrontmatter } from './export/frontmatter.mjs';
import { placement } from './export/placement.mjs';
import { SNAPSHOT_MARKETPLACE } from './installed.mjs';

const USAGE = 'usage: node tools/plugin-snapshot.mjs <kit> <setup> <id> [--yes --expect <hash>]\n       node tools/plugin-snapshot.mjs --remove <setup> <id> [--yes]';
const KEYS = ['name', 'version', 'description', 'license', 'author'];
const ROOT_ENTRIES = new Set(['.claude-plugin', 'skills', 'agents']);
const MARKET_DESCRIPTION = 'The Studio OS domains in this snapshot, one plugin each, written by the kit\'s tools/plugin-snapshot.mjs, each unchanged since its check.';

class BadInput extends Error {}
class Refusal extends Error {}

const lstatOrNull = (p) => { try { return lstatSync(p); } catch { return null; } };
// A path the tool writes through, or reads a plugin from: refused when it is a link, so nothing is written
// outside the snapshot or read from outside the folder it names.
function noLink(p, label = p) {
  if (lstatOrNull(p)?.isSymbolicLink()) throw new Refusal(`${label} is a link`);
}

// Folders the pinned SkillSpector never walks (its _SKIP_DIRS): a file under one would reach the snapshot
// unscanned, so it is refused, not skipped.
const UNSCANNED = new Set(['__pycache__', 'node_modules', '.venv', 'venv', '.tox', '.pytest_cache']);
// The export's never-shipped names: no kit plugin holds one.
const NEVER_SHIPPED = new Set(['.git', '.DS_Store']);

// Every file under root/rel, as POSIX paths relative to root, sorted; a link, anything but a file or a folder,
// or a name above is refused, so nothing the scanner never walks can be pulled in.
function files(root, rel = '') {
  const out = [];
  for (const e of readdirSync(path.join(root, rel), { withFileTypes: true })) {
    const r = rel ? `${rel}/${e.name}` : e.name;
    if (UNSCANNED.has(e.name)) throw new Refusal(`${r}: the scanner never walks a ${e.name} folder, so no ${e.name} goes into a kit plugin`);
    if (NEVER_SHIPPED.has(e.name)) throw new Refusal(`${r}: a ${e.name} is never part of a kit plugin`);
    const st = lstatSync(path.join(root, r));
    if (st.isSymbolicLink()) throw new Refusal(`${r} is a link`);
    if (st.isDirectory()) out.push(...files(root, r));
    else if (st.isFile()) out.push(r);
    else throw new Refusal(`${r} is not a file`);
  }
  return out.sort();
}

// A path in one Unicode form and one letter case, so `ONE` and `one`, or `café` composed and decomposed, are one
// path, as a case-insensitive disk may take them. Upper then lower case joins what lower case alone keeps apart
// (Σ, ς and σ); it is over-strict elsewhere, which only refuses more.
export const pathKey = (p) => p.normalize('NFC').toUpperCase().toLowerCase();

// Path inside the plugin → kit path of the pack file it must equal, by the pack's placement rule. Two pack
// files placed on one path (a stub named like the domain), by pathKey, would let one hide the other: refused.
function expected(kit, id) {
  const map = new Map();
  const seen = new Map();
  const put = (to, from) => {
    const key = pathKey(to);
    if (seen.has(key)) throw new Refusal(`${from} and ${seen.get(key)} would both go to ${to}`);
    seen.set(key, from);
    map.set(to, from);
  };
  for (const [from, to] of placement('pack', id, kit)) {
    noLink(path.join(kit, from), from);
    // A link at any folder above it (the pack, its agents/ or stubs/) is read through by placement; the scanner
    // skips what a link leads to. The real path must be the path itself.
    if (realpathSync(path.join(kit, from)) !== path.join(realpathSync(kit), from)) throw new Refusal(`${from} is reached through a link`);
    if (lstatSync(path.join(kit, from)).isDirectory()) for (const f of files(path.join(kit, from))) put(`${to}/${f}`, `${from}/${f}`);
    else put(to, from);
  }
  return map;
}

// plugin.json as the kit builds it, and nothing more: a key such as hooks, mcpServers or lspServers would
// load what no scan read.
function checkManifest(pj, id, where, description) {
  const bad = (why) => new Refusal(`${where}/.claude-plugin/plugin.json: ${why}`);
  if (!pj || typeof pj !== 'object' || Array.isArray(pj)) throw bad('not a JSON object');
  const extra = Object.keys(pj).filter((k) => !KEYS.includes(k));
  if (extra.length) throw bad(`holds ${extra.join(', ')}, which a kit plugin never has`);
  if (pj.name !== id) throw bad(`its name is ${JSON.stringify(pj.name)}, not ${id}`);
  if (typeof pj.version !== 'string' || !/^\d+\.\d+\.\d+$/.test(pj.version)) throw bad(`its version ${JSON.stringify(pj.version)} is not x.y.z`);
  if (typeof pj.description !== 'string') throw bad('it has no description');
  if (description !== undefined && pj.description !== description) throw bad('its description is not the scanned entry\'s');
  if (pj.license !== undefined && typeof pj.license !== 'string') throw bad('its license is not text');
  if (pj.author !== undefined && (typeof pj.author !== 'object' || pj.author === null || Object.keys(pj.author).join() !== 'name' || typeof pj.author.name !== 'string')) throw bad('its author holds more than a name');
  return pj;
}

const readJson = (file, where) => {
  try { return JSON.parse(readFileSync(file, 'utf8')); } catch (e) { throw new Refusal(`${where}: ${e.message}`); }
};

// The kit's plugins/<id>/, proven against the pack: the files to write, as [path in the plugin, bytes].
export function checkKitPlugin(kit, id) {
  const want = expected(kit, id);
  const root = path.join(kit, 'plugins', id);
  noLink(root, `plugins/${id}`);
  if (realpathSync(root) !== path.join(realpathSync(kit), 'plugins', id)) throw new Refusal(`plugins/${id} is reached through a link`);
  const have = files(root);
  const extra = have.filter((f) => !want.has(f) && f !== 'README.md' && f !== '.claude-plugin/plugin.json');
  if (extra.length) throw new Refusal(`plugins/${id}/${extra[0]} is not in the pack${extra.length > 1 ? ` (and ${extra.length - 1} more)` : ''}`);
  const out = [];
  for (const [to, from] of want) {
    if (!have.includes(to)) throw new Refusal(`plugins/${id}/${to} is missing`);
    const bytes = readFileSync(path.join(kit, from));
    if (!bytes.equals(readFileSync(path.join(root, to)))) throw new Refusal(`plugins/${id}/${to} differs from ${from}, the copy that was scanned`);
    out.push([to, bytes]);
  }
  const entry = readFileSync(path.join(kit, 'catalog/packs', id, 'SKILL.md'), 'utf8');
  const description = String(parseFrontmatter(entry).data?.description ?? '');
  const pj = checkManifest(readJson(path.join(root, '.claude-plugin/plugin.json'), `plugins/${id}/.claude-plugin/plugin.json`), id, `plugins/${id}`, description);
  out.push(['.claude-plugin/plugin.json', Buffer.from(`${JSON.stringify(pj, null, 2)}\n`)]);
  return out.sort((a, b) => (a[0] < b[0] ? -1 : 1));
}

// Over every file the snapshot would get, path and bytes: what the scan must not have seen change.
export function snapshotHash(out) {
  const h = createHash('sha256');
  for (const [p, bytes] of out) h.update(`${p}\0${bytes.length}\0`).update(bytes);
  return h.digest('hex');
}

// A plugin folder already in the snapshot: only the kit's shape, so the marketplace never lists anything else.
function checkSnapshotPlugin(snap, name) {
  const where = `adoption/plugins/plugins/${name}`;
  const root = path.join(snap, 'plugins', name);
  const st = lstatSync(root);
  if (st.isSymbolicLink()) throw new Refusal(`${where} is a link`);
  if (!st.isDirectory()) throw new Refusal(`${where} is not a folder`);
  const all = files(root);
  const odd = all.find((f) => !ROOT_ENTRIES.has(f.split('/')[0]) || (f.startsWith('.claude-plugin/') && f !== '.claude-plugin/plugin.json'));
  if (odd) throw new Refusal(`${where}/${odd} is not part of a kit plugin`);
  if (!all.includes('.claude-plugin/plugin.json')) throw new Refusal(`${where} has no .claude-plugin/plugin.json`);
  return checkManifest(readJson(path.join(root, '.claude-plugin/plugin.json'), `${where}/.claude-plugin/plugin.json`), name, where);
}

const listed = (snap, skip) => (existsSync(path.join(snap, 'plugins')) ? readdirSync(path.join(snap, 'plugins')).filter((n) => n !== skip).sort() : []);

function marketplace(entries) {
  return `${JSON.stringify({ name: SNAPSHOT_MARKETPLACE, owner: { name: 'Studio OS' }, description: MARKET_DESCRIPTION,
    plugins: entries.map((pj) => ({ name: pj.name, source: `./plugins/${pj.name}`, description: pj.description })) }, null, 2)}\n`;
}

// Written beside, then renamed over, so a reader never sees half a file.
function writeAtomic(file, text) {
  writeFileSync(`${file}.next`, text);
  renameSync(`${file}.next`, file);
}

const isId = (id) => typeof id === 'string' && /^[a-z0-9][a-z0-9-]*$/.test(id);
const inside = (child, parent) => { const r = path.relative(parent, child); return r === '' || (!r.startsWith('..') && !path.isAbsolute(r)); };

// The snapshot's paths, none of them a link: the tool writes nowhere else.
function folders(setup) {
  if (!existsSync(setup) || !lstatSync(setup).isDirectory()) throw new BadInput(`no setup folder at ${setup}`);
  const snap = path.join(setup, 'adoption', 'plugins');
  const p = {
    snap, stage: path.join(snap, '.next'), plugins: path.join(snap, 'plugins'), meta: path.join(snap, '.claude-plugin'),
    market: path.join(snap, '.claude-plugin', 'marketplace.json'), ignore: path.join(snap, '.gitignore'),
  };
  for (const q of [path.join(setup, 'adoption'), snap, p.stage, p.plugins, p.meta, p.market, `${p.market}.next`, p.ignore, `${p.ignore}.next`]) noLink(q, path.relative(setup, q).split(path.sep).join('/'));
  // A snapshot written under another marketplace name (studio-os, the kit's own, before v4.0.0's rename) is
  // known to Claude Code under that name: renaming it here would leave its plugins pointing at a marketplace
  // a `marketplace add` of the kit folder or GitHub repoints. It is taken out first, by hand.
  if (existsSync(p.market)) {
    const name = readJson(p.market, 'adoption/plugins/.claude-plugin/marketplace.json')?.name;
    // A name that is no plain id goes into no command shown to be run.
    if (!isId(name)) throw new Refusal(`adoption/plugins/.claude-plugin/marketplace.json is not one this tool wrote (its name is ${JSON.stringify(name)}): look at it, and at \`claude plugin marketplace list --json\`, before anything is removed`);
    if (name !== SNAPSHOT_MARKETPLACE) {
      throw new Refusal(`adoption/plugins/.claude-plugin/marketplace.json names the marketplace ${name}, not ${SNAPSHOT_MARKETPLACE}: `
        + `run \`claude plugin uninstall <name>@${name} --scope user --keep-data\` for each plugin of it that \`claude plugin list --json\` shows, `
        + `then \`claude plugin marketplace remove ${name}\`, delete the folder ${snap}, and write each domain again from its card`);
    }
  }
  return p;
}

// The kit's own marketplace (its root .claude-plugin/marketplace.json) must never have the snapshot's name: a
// `marketplace add` of the kit folder or GitHub would then repoint every plugin installed from the snapshot.
function kitMarketplaceApart(kit) {
  const f = path.join(kit, '.claude-plugin', 'marketplace.json');
  const name = existsSync(f) ? readJson(f, '.claude-plugin/marketplace.json')?.name : undefined;
  if (name === SNAPSHOT_MARKETPLACE) throw new Refusal(`the kit's own marketplace is named ${name}, the snapshot's name: adding the kit folder or GitHub would repoint the snapshot's plugins`);
}

// The snapshot folder, made with its .gitignore first, so even a staging folder left by a crash stays out of git.
function prepare(p) {
  mkdirSync(p.snap, { recursive: true });
  // Always `*`: a .gitignore already there with other lines (`!*`) would let git track the live plugin.
  writeAtomic(p.ignore, '*\n');
  rmSync(p.stage, { recursive: true, force: true });
  mkdirSync(p.stage);
  mkdirSync(p.plugins, { recursive: true });
  mkdirSync(p.meta, { recursive: true });
}

export function snapshot(kit, setup, id, { yes = false, expect, log = console.log } = {}) {
  if (!isId(id)) throw new BadInput(`not a domain id: ${id}`);
  if (!existsSync(path.join(kit, 'catalog/packs', id, 'SKILL.md'))) throw new BadInput(`no domain ${id} in ${kit}/catalog/packs`);
  if (!existsSync(path.join(kit, 'plugins', id))) throw new BadInput(`no plugin ${id} in ${kit}/plugins`);
  if (yes && !/^[0-9a-f]{64}$/.test(expect ?? '')) throw new BadInput('--yes needs --expect <hash>, the hash the run before the scan printed');
  kitMarketplaceApart(kit);
  const p = folders(setup);
  if (inside(realpathSync(setup), realpathSync(kit))) throw new BadInput('the setup is inside the kit folder: the snapshot must sit outside it');
  const out = checkKitPlugin(kit, id);
  const hash = snapshotHash(out);
  const others = listed(p.snap, id).map((n) => checkSnapshotPlugin(p.snap, n));
  const pj = JSON.parse(out.find(([f]) => f === '.claude-plugin/plugin.json')[1]);
  const target = path.join(p.plugins, id);
  noLink(target, `adoption/plugins/plugins/${id}`);
  if (!yes) {
    log(`plugins/${id}/ matches catalog/packs/${id}/ byte for byte, as placed (${out.length - 1} files), and its plugin.json holds only ${Object.keys(pj).join(', ')} (version ${pj.version}).`);
    log(`${existsSync(target) ? 'Would replace' : 'Would write'} ${target}:`);
    for (const [f] of out) log(`- ${f}`);
    log(`and ${p.market}, listing ${[...others.map((o) => o.name), id].sort().join(', ')}.`);
    log(`hash: ${hash}`);
    log(`Nothing written. After the scan, run it again with --yes --expect ${hash}: it writes only if these files are unchanged.`);
    return 0;
  }
  if (hash !== expect) throw new Refusal(`the files are not the ones checked before the scan (hash ${hash}, expected ${expect}): scan the domain again, from the run without --yes`);
  prepare(p);
  for (const [f, bytes] of out) {
    const file = path.join(p.stage, id, ...f.split('/'));
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, bytes);
  }
  if (existsSync(target)) renameSync(target, path.join(p.stage, `old-${id}`));
  renameSync(path.join(p.stage, id), target);
  writeAtomic(p.market, marketplace([...others, pj].sort((a, b) => (a.name < b.name ? -1 : 1))));
  rmSync(p.stage, { recursive: true, force: true });
  log(`Written, hash ${hash}. After the install, in what \`claude plugin list --json\` prints for ${id}@${SNAPSHOT_MARKETPLACE}, its \`readFromFolder\` must be ${target}.`);
  return 0;
}

export function remove(setup, id, { yes = false, log = console.log } = {}) {
  if (!isId(id)) throw new BadInput(`not a domain id: ${id}`);
  const p = folders(setup);
  const target = path.join(p.plugins, id);
  const present = Boolean(lstatOrNull(target));
  // A run stopped between its renames leaves the folder gone but the domain still listed: the listing goes too.
  const stillListed = existsSync(p.market) && (readJson(p.market, 'adoption/plugins/.claude-plugin/marketplace.json').plugins || []).some((e) => e?.name === id);
  if (!present && !stillListed) { log(`${id} is not in the snapshot ${p.snap}: nothing to remove.`); return 0; }
  noLink(target, `adoption/plugins/plugins/${id}`);
  const others = listed(p.snap, id).map((n) => checkSnapshotPlugin(p.snap, n));
  log(`${present ? `Removes ${target}, and lists` : `${id}'s folder is already gone; lists`} ${others.length ? others.map((o) => o.name).join(', ') : 'no plugin'} in ${p.market}.`);
  if (!yes) { log('Nothing removed. Run it again with --yes to remove it.'); return 0; }
  prepare(p);
  if (present) renameSync(target, path.join(p.stage, `old-${id}`));
  writeAtomic(p.market, marketplace(others));
  rmSync(p.stage, { recursive: true, force: true });
  log(others.length ? 'Removed.' : `Removed. No plugin is left in the snapshot: run \`claude plugin marketplace remove ${SNAPSHOT_MARKETPLACE}\`, then the folder ${p.snap} can go.`);
  return 0;
}

export function main(argv, { log = console.log, err = console.error } = {}) {
  const removing = argv[0] === '--remove';
  try {
    const args = [];
    let yes = false;
    let expect;
    for (let i = 0; i < argv.length; i++) {
      if (argv[i] === '--yes') yes = true;
      else if (argv[i] === '--expect' && !removing && argv[i + 1] !== undefined) expect = argv[++i];
      else if (argv[i] === '--remove' && i === 0) continue;
      else if (argv[i].startsWith('--')) throw new BadInput(USAGE);
      else args.push(argv[i]);
    }
    if (removing) {
      if (args.length !== 2) throw new BadInput(USAGE);
      return remove(path.resolve(args[0]), args[1], { yes, log });
    }
    if (args.length !== 3) throw new BadInput(USAGE);
    return snapshot(path.resolve(args[0]), path.resolve(args[1]), args[2], { yes, expect, log });
  } catch (e) {
    if (e instanceof Refusal) { err(`refused: ${e.message}. ${removing ? 'Nothing was removed.' : 'Nothing was written to the snapshot.'}`); return 1; }
    err(e instanceof BadInput ? e.message : `error: ${e.message}`);
    return 2;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = main(process.argv.slice(2));
