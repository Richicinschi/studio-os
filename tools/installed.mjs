// tools/installed.mjs
// The adoption's install record, adoption/installed.json in the adopter's setup (public issues #60, #30):
// for each item, the kit version and the item's content hash from catalog/features.json, the decision,
// every file the install created or edited with a SHA-256 of its content, the folders it created, and
// every settings key it added with a SHA-256 of its value. Run from the kit's folder, like the other tools:
//   node tools/installed.mjs record <setup> <id> <decision> [--created <path>]... [--edited <path>]... [--made <folder>]... [--setting <file>#<key>]...
//   node tools/installed.mjs record <setup> <id> ADOPT --plugin <name>@<marketplace> --plugin-version <v> [--scope user|project|local]
//   node tools/installed.mjs checked <setup> <id> pass|fail
//   node tools/installed.mjs check <setup> [<id>...] [--plugins-json <file>]
//   node tools/installed.mjs receipt <setup>
//   node tools/installed.mjs undo <setup> (<id>... | --all) [--yes] [--plugins-json <file>]
//   node tools/installed.mjs restore <setup> <stamp> [--yes]
//   node tools/installed.mjs where <setup> <id> <file name>
//   claude plugin list --json | node tools/installed.mjs plugin <setup> <name>@<marketplace>
// <id> is the item's card name (cards/<id>.md: pack-<id> for a domain); the scan keys agent:<id> and
// pack:<id> are read too. A path is relative to <setup>, absolute, or starts with ~/; a folder records
// every file in it, and the folder itself, so a file added to it later shows. A settings key is a dot
// path into a JSON file (hooks.PreToolUse). The decision is ADOPT, ADAPT, FOLD, SKIP or UNDONE; recording
// an item again replaces its entry, which then counts as the latest write.
// `check` prints, per item, whether each recorded file and key is unchanged, changed, missing or added
// since, and whether the kit's copy changed since the install; with ids, it lists every file and key of
// those items, and which other items recorded the same one: what an undo works from. A file or key a later
// item recorded again, and left as that item wrote it, is "rewritten by" that item, not a change.
// `receipt` prints a summary that names kit items only, never a path or an item from outside the kit.
// `undo` takes items, or --all (every item, the newest first), and prints per item what it would remove:
// each created file that is unchanged, that no item outside the set wrote and that no link leads to, then
// the folders the record names (created, or made with --made to hold the item), once empty, never a folder
// above them; everything else, with the reason, is kept for the card's Undo. With --yes it moves those
// files to adoption/removed/<stamp>/, beside the record as it was and a manifest, removes the empty
// folders, and records an item UNDONE when nothing of it is kept. `restore` puts a stamp back: its folders,
// its files and the record, after checking that nothing would be overwritten.
// `where` prints the path of an item's recorded file, for check blocks.
// A domain installed as a Claude Code plugin is recorded by the plugin, its version and its scope, with no
// files: `check` compares its version with the kit's plugins/<name>/.claude-plugin/plugin.json and, with
// --plugins-json, flags a kit plugin that does not load from its snapshot folder, `undo`
// prints the `claude plugin uninstall ... --keep-data` command, and `undo --yes` records it UNDONE only
// when --plugins-json, what `claude plugin list --json` printed after the uninstall, no longer lists it.
// `plugin` reads that list on its input and prints where an enabled plugin loads from (readFromFolder, else
// installPath), `not installed`, or `plugin check could not run` when there was no list: the check blocks'
// `plugin` helper. `plugin-of <setup> <id>` prints the plugin an item is recorded as, for their `entry` helper.
// Apart from undo --yes and restore --yes, it writes only adoption/installed.json, and never into the kit's folder.
// Exit 0; `check` exits 1 when anything changed, is missing or was added, or a kit plugin does not load from
// its snapshot folder; `undo --yes` exits 1 when a
// plugin is not shown gone; `restore` exits 1 when it refuses; `plugin` exits 1 when not installed, 3 with
// no list; 2 on bad input or an error.
import { createHash } from 'node:crypto';
import { constants, copyFileSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmdirSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isSkipped } from './export/item-hash.mjs';

export const RECORD = 'adoption/installed.json';
export const DECISIONS = ['ADOPT', 'ADAPT', 'FOLD', 'SKIP', 'UNDONE'];
const KIT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export class BadInput extends Error {}

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');
const posix = (p) => p.split(path.sep).join('/');
// JSON with its keys sorted, so a value hashes the same whatever order its keys were written in.
const canon = (v) => (Array.isArray(v) ? `[${v.map(canon).join(',')}]`
  : v && typeof v === 'object' ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canon(v[k])}`).join(',')}}`
    : JSON.stringify(v));

function readJson(file, what = file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch (e) {
    throw new BadInput(`${what}: ${e instanceof SyntaxError ? 'not valid JSON' : 'cannot be read'} (${e.message})`);
  }
}

// `abs` relative to `base` when it is inside it ('' for base itself), else null.
function inside(base, abs) {
  const rel = path.relative(base, abs);
  return rel === '..' || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel) ? null : rel;
}

// The kit's version, from the top section of its CHANGELOG.md: "v3.5.0".
export function kitVersion(kit = KIT) {
  const f = path.join(kit, 'CHANGELOG.md');
  return (existsSync(f) && readFileSync(f, 'utf8').match(/^## (v\d+\.\d+\.\d+)/m)?.[1]) || null;
}

// Each menu item's and domain's content hash, from catalog/features.json, under its card name and its
// scan key: <id> and <kind>:<id> for an item, <id>, pack-<id> and pack:<id> for a domain.
export function kitHashes(kit = KIT) {
  const f = path.join(kit, 'catalog/features.json');
  const out = new Map();
  if (!existsSync(f)) return out;
  const features = readJson(f, 'catalog/features.json');
  for (const m of features.modules || []) for (const it of m.items || []) for (const k of [it.id, `${it.kind}:${it.id}`]) out.set(k, it.hash || null);
  for (const d of features.domains || []) for (const k of [d.id, `pack-${d.id}`, `pack:${d.id}`]) out.set(k, d.hash || null);
  return out;
}

// A path as recorded: relative to the setup inside it, ~/ under the home folder, else absolute; always /.
function stored(setup, abs, home) {
  const rel = inside(setup, abs);
  if (rel) return posix(rel);
  const inHome = inside(home, abs);
  if (inHome) return `~/${posix(inHome)}`;
  return posix(abs);
}
function resolved(setup, p, home) {
  if (/^~[\\/]/.test(p)) return path.join(home, p.slice(2));
  return path.isAbsolute(p) ? p : path.resolve(setup, p);
}

const isDir = (abs) => existsSync(abs) && statSync(abs).isDirectory();
// Every file in a folder but the names that never ship, sorted.
function filesIn(abs) {
  return readdirSync(abs, { recursive: true }).map(String).filter((r) => !isSkipped(r))
    .map((r) => path.join(abs, r)).filter((f) => statSync(f).isFile()).sort();
}

function settingValue(abs, key, what) {
  if (!existsSync(abs)) return undefined;
  let v = readJson(abs, what);
  for (const part of key.split('.')) {
    if (!v || typeof v !== 'object' || Array.isArray(v) || !Object.hasOwn(v, part)) return undefined;
    v = v[part];
  }
  return v;
}

export function readRecord(setup) {
  const f = path.join(setup, RECORD);
  if (!existsSync(f)) return { format: 1, items: [] };
  const rec = readJson(f, RECORD);
  const ok = rec && Array.isArray(rec.items) && rec.items.every((it) => it && typeof it.id === 'string'
    && Array.isArray(it.files) && Array.isArray(it.settings) && (it.folders === undefined || Array.isArray(it.folders)));
  if (!ok) throw new BadInput(`${RECORD} is not an install record this tool wrote`);
  for (const it of rec.items) it.folders ||= [];
  return rec;
}
function writeRecord(setup, rec) {
  mkdirSync(path.join(setup, 'adoption'), { recursive: true });
  writeFileSync(path.join(setup, RECORD), `${JSON.stringify(rec, null, 2)}\n`);
}

const localDate = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function refuseKit(setup, kit) {
  if (inside(path.resolve(kit), path.resolve(setup)) !== null) throw new BadInput('the setup is the kit\'s folder or inside it: give the path of your own setup');
}

export const SCOPES = ['user', 'project', 'local'];
export const PLUGIN_ID = /^[A-Za-z0-9][\w.-]*@[A-Za-z0-9][\w.-]*$/;
// What the `plugin` command prints when `claude plugin list --json` gave no list. It also writes the
// file UNRUN_ENV names, when set: check-setup's channel, which a card's redirect cannot hide.
export const COULD_NOT_RUN = 'plugin check could not run';
export const UNRUN_ENV = 'STUDIO_OS_PLUGIN_UNRUN';
const SEMVER = /^\d+\.\d+\.\d+(?:[-+][\w.-]+)?$/;

// A plugin entry's own fields, checked: the plugin is adopted as it is, and Claude Code keeps its files.
function pluginFields({ decision, plugin, pluginVersion, scope, created, edited, made, settings }) {
  if (plugin === undefined) {
    if (pluginVersion !== undefined || scope !== undefined) throw new BadInput('--plugin-version and --scope go only with a plugin (--plugin <name>@<marketplace>)');
    return {};
  }
  if (!PLUGIN_ID.test(plugin)) throw new BadInput(`a plugin is <name>@<marketplace>, not "${plugin}"`);
  if (!SEMVER.test(pluginVersion || '')) throw new BadInput('a plugin entry needs --plugin-version, the version `claude plugin list --json` prints for it');
  const s = scope ?? 'user';
  if (!SCOPES.includes(s)) throw new BadInput(`scope must be one of ${SCOPES.join(', ')}, not "${scope}"`);
  if (decision !== 'ADOPT') throw new BadInput('a plugin is adopted as it is: its decision is ADOPT');
  if (created.length || edited.length || made.length || settings.length) throw new BadInput('a plugin entry records no files or settings keys: Claude Code keeps the plugin\'s files');
  return { plugin, pluginVersion, scope: s };
}

// Records one item, replacing an earlier entry for it; returns the entry.
export function recordItem(setup, { id, decision, created = [], edited = [], made = [], settings = [], plugin, pluginVersion, scope }, { kit = KIT, home = os.homedir(), today = localDate() } = {}) {
  refuseKit(setup, kit);
  const dec = String(decision || '').toUpperCase();
  if (!id) throw new BadInput('an item id is needed');
  if (!DECISIONS.includes(dec)) throw new BadInput(`decision must be one of ${DECISIONS.join(', ')}, not "${decision}"`);
  const asPlugin = pluginFields({ decision: dec, plugin, pluginVersion, scope, created, edited, made, settings });
  const files = [];
  const folders = [];
  const own = path.join(setup, 'adoption');
  for (const [how, list] of [['created', created], ['edited', edited]]) {
    for (const p of list) {
      const abs = resolved(setup, p, home);
      if (!existsSync(abs)) throw new BadInput(`not found: ${p}`);
      if (inside(own, abs) !== null) throw new BadInput(`${p} is in adoption/, the adoption's own record: record only what the install wrote`);
      if (isDir(abs) && inside(abs, own) !== null) throw new BadInput(`${p} holds adoption/, the adoption's own record: record only what the install wrote`);
      if (isDir(abs)) {
        folders.push({ path: stored(setup, abs, home), how });
        for (const f of filesIn(abs)) files.push({ path: stored(setup, f, home), how, sha256: sha256(readFileSync(f)) });
      } else files.push({ path: stored(setup, abs, home), how, sha256: sha256(readFileSync(abs)) });
    }
  }
  // A folder the install made only to hold its files, such as .claude/agents/ in a setup that had none: an
  // undo removes it once empty, and nothing in it counts as this item's.
  for (const p of made) {
    const abs = resolved(setup, p, home);
    if (!isDir(abs)) throw new BadInput(`not a folder: ${p}`);
    folders.push({ path: stored(setup, abs, home), how: 'made' });
  }
  // A path given twice (a folder and a file in it) is recorded once.
  const seen = new Set();
  for (let k = files.length - 1; k >= 0; k -= 1) { if (seen.has(files[k].path)) files.splice(k, 1); else seen.add(files[k].path); }
  const keys = settings.map((s) => {
    const at = s.lastIndexOf('#');
    if (at < 1 || at === s.length - 1) throw new BadInput(`a setting is <file>#<key>, not "${s}"`);
    const file = s.slice(0, at);
    const key = s.slice(at + 1);
    const v = settingValue(resolved(setup, file, home), key, file);
    if (v === undefined) throw new BadInput(`no key ${key} in ${file}`);
    return { file: stored(setup, resolved(setup, file, home), home), key, sha256: sha256(canon(v)) };
  });
  const entry = {
    id, decision: dec, date: today, kitVersion: kitVersion(kit), kitHash: kitHashes(kit).get(id) ?? null,
    check: dec === 'SKIP' || dec === 'UNDONE' ? 'n/a' : 'pending', ...asPlugin, files, folders, settings: keys,
  };
  const rec = readRecord(setup);
  rec.items = [...rec.items.filter((it) => it.id !== id), entry];
  writeRecord(setup, rec);
  return entry;
}

// Sets an item's check result: pass or fail.
export function setCheck(setup, id, result, { kit = KIT } = {}) {
  refuseKit(setup, kit);
  if (!['pass', 'fail'].includes(result)) throw new BadInput(`a check is pass or fail, not "${result}"`);
  const rec = readRecord(setup);
  const it = rec.items.find((x) => x.id === id);
  if (!it) throw new BadInput(`no item ${id} in ${RECORD}`);
  it.check = result;
  writeRecord(setup, rec);
  return it;
}

// Recorded parts, comparable across items: a file by its path; a settings key by its file and dot path.
const partsOf = (it) => [...it.files.map((f) => ({ kind: 'file', path: f.path, sha256: f.sha256, rec: f })),
  ...it.settings.map((s) => ({ kind: 'key', file: s.file, key: s.key, sha256: s.sha256, rec: s }))];
const within = (key, outer) => key === outer || key.startsWith(`${outer}.`);
// Whether part b covers part a: the same file, or a key equal to a's or holding it.
const covers = (b, a) => (a.kind === 'file' ? b.kind === 'file' && b.path === a.path : b.kind === 'key' && b.file === a.file && within(a.key, b.key));
const overlaps = (a, b) => covers(a, b) || covers(b, a);

// The marketplace a kit domain installs from: the setup's snapshot, <setup>/adoption/plugins/, which
// tools/plugin-snapshot.mjs writes. Never the kit's own marketplace name, studio-os (the kit's root
// .claude-plugin/marketplace.json): a later `marketplace add` of the kit folder or GitHub under the same name
// would repoint every plugin installed from the snapshot (docs/facts.md).
export const SNAPSHOT_MARKETPLACE = 'my-studio-os';
export const KIT_MARKETPLACE = 'studio-os';
// The folder a kit plugin must load from: its folder in the setup's snapshot.
export const snapshotFolder = (setup, name) => path.join(setup, 'adoption', 'plugins', 'plugins', name);

// The version of one of the kit's plugins (plugins/<name>/.claude-plugin/plugin.json) for a plugin installed
// from the snapshot, or null for a plugin from another marketplace or one the kit does not hold.
export function kitPluginVersion(kit, plugin) {
  const [name, market] = plugin.split('@');
  const f = path.join(kit, 'plugins', name, '.claude-plugin/plugin.json');
  if (market !== SNAPSHOT_MARKETPLACE || !existsSync(f)) return null;
  return readJson(f, `plugins/${name}/.claude-plugin/plugin.json`).version || null;
}

// Where a kit plugin loads from, by the plugin list (what `claude plugin list --json` prints in the setup):
// `snapshot` when it is its snapshot folder, `elsewhere` (with the folder) when it is any other, `not loaded`
// when it is not listed or not enabled there, `not checked` with no list. A folder that cannot be resolved,
// the snapshot's included, is never taken for the snapshot.
function loadsFrom(setup, plugin, list) {
  if (list === undefined) return { state: 'not checked' };
  const where = pluginPath(list, plugin);
  if (where === null) return { state: 'not loaded' };
  const snap = snapshotFolder(setup, plugin.split('@')[0]);
  const real = (p) => {
    try {
      // The system's own spelling of the path (on Windows its case and long names), so two spellings of one
      // folder meet and two folders on a case-sensitive disk stay apart.
      return realpathSync.native(path.resolve(p));
    } catch { return null; }
  };
  const [a, b] = [real(where), real(snap)];
  return a !== null && a === b ? { state: 'snapshot' } : { state: 'elsewhere', where, snap: posix(snap) };
}

// Every recorded item with the state of each file and key now, and of the kit's copy.
export function checkSetup(setup, { kit = KIT, home = os.homedir(), ids = [], pluginList } = {}) {
  const rec = readRecord(setup);
  for (const id of ids) if (!rec.items.some((it) => it.id === id)) throw new BadInput(`no item ${id} in ${RECORD}`);
  const hashes = kitHashes(kit);
  const now = kitVersion(kit);
  const cache = new Map();
  const current = (p) => {
    const k = p.kind === 'file' ? `f ${p.path}` : `k ${p.file}#${p.key}`;
    if (!cache.has(k)) {
      if (p.kind === 'file') {
        const abs = resolved(setup, p.path, home);
        cache.set(k, existsSync(abs) && statSync(abs).isFile() ? sha256(readFileSync(abs)) : null);
      } else {
        const v = settingValue(resolved(setup, p.file, home), p.key, p.file);
        cache.set(k, v === undefined ? null : sha256(canon(v)));
      }
    }
    return cache.get(k);
  };
  const all = rec.items.map(partsOf);
  const state = (i, p) => {
    const nowSha = current(p);
    if (nowSha === null) return { state: 'missing' };
    if (nowSha === p.sha256) return { state: 'unchanged' };
    // The latest later item that recorded this part, or a key holding it: if what it recorded is still as
    // it wrote it, the change is that item's.
    for (let j = rec.items.length - 1; j > i; j -= 1) {
      const later = all[j].find((q) => covers(q, p));
      if (later) return current(later) === later.sha256 ? { state: 'rewritten', by: rec.items[j].id } : { state: 'changed' };
    }
    // A later key inside this one may explain part of the change, not all of it: say so, still a change.
    const inner = rec.items.slice(i + 1).flatMap((it, k) => all[i + 1 + k].filter((q) => covers(p, q)).map((q) => `${it.id} wrote ${q.key}`));
    return inner.length ? { state: 'changed', note: `${inner.join(', ')} inside it since` } : { state: 'changed' };
  };
  const items = rec.items.map((it, i) => {
    const shared = (p) => rec.items.filter((x, j) => j !== i && all[j].some((q) => overlaps(q, p))).map((x) => x.id);
    const parts = all[i].map((p) => ({ ...p.rec, kind: p.kind, ...state(i, p), shared: shared(p) }));
    // Files in a folder the install created that it did not write, and that no other item recorded.
    const known = new Set(rec.items.flatMap((x) => x.files.map((f) => f.path)));
    const added = it.folders.filter((d) => d.how === 'created').flatMap((d) => {
      const abs = resolved(setup, d.path, home);
      return isDir(abs) ? filesIn(abs).map((f) => stored(setup, f, home)).filter((p) => !known.has(p)) : [];
    }).map((p) => ({ path: p, how: 'added', kind: 'file', state: 'added', shared: [] }));
    // A plugin is compared by its version: a change elsewhere in the domain, its card, leaves the plugin as it was.
    if (it.plugin) {
      const kitPlugin = kitPluginVersion(kit, it.plugin);
      const kitState = !kitPlugin ? 'unknown' : kitPlugin === it.pluginVersion ? 'same' : 'changed';
      // A kit plugin loads from its snapshot folder or it is flagged; a plugin from outside the kit is not read.
      const loads = it.plugin.split('@')[1] === SNAPSHOT_MARKETPLACE ? loadsFrom(setup, it.plugin, pluginList) : undefined;
      return { ...it, parts: [...parts, ...added], kit: kitState, kitPlugin, loads };
    }
    const kitNow = hashes.get(it.id);
    const kitState = !it.kitHash || !kitNow ? 'unknown' : kitNow === it.kitHash ? 'same' : 'changed';
    return { ...it, parts: [...parts, ...added], kit: kitState, kitNow: now };
  });
  const shown = ids.length ? items.filter((it) => ids.includes(it.id)) : items;
  const clean = shown.every((it) => it.parts.every((x) => x.state === 'unchanged' || x.state === 'rewritten')
    && !['elsewhere', 'not loaded'].includes(it.loads?.state));
  return { items: shown, clean };
}

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function checkText({ items }, { all = false } = {}) {
  if (!items.length) return 'No items recorded yet.';
  const out = [];
  for (const it of items) {
    const bad = it.parts.filter((x) => !['unchanged', 'rewritten'].includes(x.state));
    const files = it.parts.filter((x) => x.kind === 'file' && x.state !== 'added').length;
    const keys = it.parts.filter((x) => x.kind === 'key').length;
    const what = it.plugin ? `the plugin ${it.plugin} ${it.pluginVersion}, ${it.scope} scope`
      : it.parts.length === 0 ? 'nothing written'
        : bad.length === 0 ? `${plural(files, 'file')} and ${plural(keys, 'settings key')} unchanged since the install`
          : `${bad.length} ${bad.length === 1 ? 'file or key' : 'files or keys'} changed, missing or added since the install`;
    const kit = it.plugin
      ? (it.kit === 'same' ? `the kit's plugin is the version installed (${it.pluginVersion})`
        : it.kit === 'changed' ? `the kit's plugin is another version than the one installed (installed ${it.pluginVersion}, the kit's is ${it.kitPlugin})`
          : 'no kit plugin to compare (a plugin from outside the kit, or a kit without plugins)')
      : it.kit === 'same' ? `the kit's copy is the same as at the install (${it.kitVersion})`
        : it.kit === 'changed' ? `the kit's copy changed since ${it.kitVersion} (now ${it.kitNow})`
          : 'no kit hash to compare (an item from outside the kit, or recorded before the kit published one)';
    const l = it.loads;
    const loads = !l ? ''
      : l.state === 'snapshot' ? '; it loads from its snapshot folder'
        : l.state === 'elsewhere' ? `; it loads from ${posix(l.where)}, not from its snapshot folder ${l.snap}`
          : l.state === 'not loaded' ? `; Claude Code does not load ${it.plugin} in the setup (not listed, or not enabled)`
            : '; where it loads from was not checked: give --plugins-json <a file holding what `claude plugin list --json` prints in the setup>';
    out.push(`${it.id} (${it.decision}, ${it.date}, check ${it.check}): ${what}; ${kit}${loads}`);
    for (const x of it.parts) {
      if (!all && (x.state === 'unchanged' || x.state === 'rewritten')) continue;
      const name = x.kind === 'key' ? `${x.file}#${x.key} (settings key)` : x.state === 'added' ? `${x.path} (not written by the install)` : `${x.path} (${x.how})`;
      const note = [x.note, x.shared.length ? `also recorded by ${x.shared.join(', ')}` : ''].filter(Boolean).join('; ');
      out.push(`  ${x.state === 'rewritten' ? `rewritten by ${x.by}` : x.state}  ${name}${note ? `: ${note}` : ''}`);
    }
  }
  return out.join('\n');
}

// Where an item's recorded file of this name is, as an absolute path with / (for a card's check block).
export function whereFile(setup, id, name, { home = os.homedir() } = {}) {
  const it = readRecord(setup).items.find((x) => x.id === id);
  if (!it) throw new BadInput(`no item ${id} in ${RECORD}`);
  const found = it.files.filter((x) => x.path === name || x.path.endsWith(`/${name}`));
  if (!found.length) throw new BadInput(`no file ${name} recorded for ${id}`);
  if (found.length > 1) throw new BadInput(`${found.length} files named ${name} are recorded for ${id}: give more of the path, such as ${found[0].path}`);
  return posix(resolved(setup, found[0].path, home));
}

// Whether a path is reached through a link (a symlink, or a junction on Windows) below the setup, the home
// folder or the drive: an undo never removes through one, since the file may live outside the setup, and a
// restore never puts a file back through one. A part of the path not there yet is passed over.
function throughLink(setup, abs, home) {
  const base = [path.resolve(setup), path.resolve(home)].find((b) => inside(b, abs) !== null) || path.parse(abs).root;
  for (let p = abs; p.length > base.length; p = path.dirname(p)) {
    try { if (lstatSync(p).isSymbolicLink()) return true; } catch { /* not there: look further up */ }
  }
  return false;
}

const pluginPlan = (it) => ({ id: it.id, remove: [], folders: [], keep: [], commands: [`claude plugin uninstall ${it.plugin} --scope ${it.scope} --keep-data`], plugin: it });

// What an undo of a set of items may remove by itself, one plan per item, in the reverse order of the
// record (the newest first); `ids` undefined is every item not SKIP or UNDONE. A file goes when an item of
// the set created it, no item outside the set recorded it, it is as the last of them wrote it, and no link
// leads to it; it is listed under the first item of the set that created it. Then each folder an item
// created or made, once empty. Everything else is kept, with the reason, for the card's Undo and the
// person's answer. A plugin entry removes nothing: Claude Code does, by the command in `commands`.
export function undoPlans(setup, ids, { kit = KIT, home = os.homedir() } = {}) {
  const { items } = checkSetup(setup, { kit, home });
  const open = (it) => it.decision !== 'SKIP' && it.decision !== 'UNDONE';
  for (const id of ids || []) {
    const it = items.find((x) => x.id === id);
    if (!it) throw new BadInput(`no item ${id} in ${RECORD}`);
    if (!open(it)) throw new BadInput(`nothing to undo: ${id} is recorded as ${it.decision}`);
  }
  const set = new Set(ids || items.filter(open).map((it) => it.id));
  const creator = (p) => items.find((x) => set.has(x.id) && x.files.some((f) => f.path === p && f.how === 'created'))?.id;
  return items.filter((it) => set.has(it.id)).reverse().map((it) => {
    if (it.plugin) return pluginPlan(it);
    const remove = [];
    const keep = [];
    for (const p of it.parts) {
      const name = p.kind === 'key' ? `${p.file}#${p.key} (settings key)` : p.path;
      const by = p.kind === 'file' ? creator(p.path) : undefined;
      const outside = p.shared.filter((x) => !set.has(x));
      if (p.kind === 'key') keep.push({ name, why: 'a settings key: the card\'s Undo takes it out' });
      else if (p.path === 'adoption' || p.path.startsWith('adoption/')) keep.push({ name, why: 'in adoption/, the adoption\'s own record' });
      else if (p.how === 'edited' && !by) keep.push({ name, why: 'edited, not created: the card\'s Undo takes out what the item added' });
      else if (p.state === 'added') keep.push({ name, why: 'added since the install: ask before removing it' });
      else if (p.state === 'changed') keep.push({ name, why: 'changed since the install: ask before removing it' });
      else if (p.state === 'missing') continue;
      else if (outside.length) keep.push({ name, why: `also written by ${outside.join(', ')}` });
      else if (by !== it.id) continue;
      else if (throughLink(setup, resolved(setup, p.path, home), home)) keep.push({ name, why: 'reached through a link: it may live outside the setup' });
      else remove.push(p.path);
    }
    const folders = [...it.folders].sort((a, b) => b.path.length - a.path.length);
    return { id: it.id, remove, folders, keep, commands: [] };
  });
}

export const undoPlan = (setup, id, opts) => undoPlans(setup, [id], opts)[0];

// Whether `claude plugin list --json` (run in the setup) still lists an entry's plugin in its scope. A
// project or local install counts only for this setup; an install for another folder is another one.
export function pluginListed(list, { plugin: name, scope }, setup) {
  if (!Array.isArray(list)) throw new BadInput('the plugin list is not what `claude plugin list --json` prints (an array)');
  return list.some((p) => p && p.id === name && p.scope === scope
    && (scope === 'user' || !p.projectPath || samePlace(p.projectPath, setup)));
}

// Whether two paths name one folder: by their real paths, without case on Windows and macOS. A path
// that cannot be resolved counts as the same, so a plugin is never taken for gone by mistake.
function samePlace(a, b) {
  try {
    const [x, y] = [a, b].map((p) => realpathSync.native(path.resolve(p)));
    return process.platform === 'win32' || process.platform === 'darwin' ? x.toLowerCase() === y.toLowerCase() : x === y;
  } catch {
    return true;
  }
}

// Where an enabled plugin loads from, from `claude plugin list --json` run in the setup; null when it is
// not installed or not enabled there.
export function pluginPath(list, name) {
  if (!Array.isArray(list)) throw new BadInput('the plugin list is not what `claude plugin list --json` prints (an array)');
  // A plugin from a marketplace added from a local folder loads in place, from readFromFolder; installPath is
  // then a copy no session reads (docs/facts.md, "Claude Code: installed plugins and their skills").
  const p = list.find((x) => x && x.id === name && x.enabled === true && typeof (x.readFromFolder ?? x.installPath) === 'string');
  return p ? posix(p.readFromFolder ?? p.installPath) : null;
}

// The folders inside a folder, deepest first, never through a link.
function foldersIn(abs) {
  const out = [];
  for (const e of readdirSync(abs, { withFileTypes: true })) {
    const sub = path.join(abs, e.name);
    if (!e.isDirectory() || lstatSync(sub).isSymbolicLink()) continue;
    out.push(...foldersIn(sub), sub);
  }
  return out;
}

export const REMOVED = 'adoption/removed';
const stampOf = (d) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${[d.getHours(), d.getMinutes(), d.getSeconds()].map((n) => String(n).padStart(2, '0')).join('')}`;
// Where a stored path's copy sits in a stamp folder: setup/<path>, home/<path>, or other/<the full path>.
const aside = (p) => (p.startsWith('~/') ? `home/${p.slice(2)}` : /^([A-Za-z]:)?\//.test(p) ? `other/${p.replace(/^([A-Za-z]):/, '$1').replace(/^\//, '')}` : `setup/${p}`);

// Copy, check the copy's hash, then remove the original: never a rename, which fails across drives and
// leaves nothing to check. When the original cannot be removed, the copy goes, so the file is in one place.
function moveFile(from, to, hash) {
  mkdirSync(path.dirname(to), { recursive: true });
  copyFileSync(from, to, constants.COPYFILE_EXCL);
  if (sha256(readFileSync(to)) !== hash) { unlinkSync(to); throw new Error(`the copy of ${from} does not match its hash: the original stays`); }
  try { unlinkSync(from); } catch (e) { unlinkSync(to); throw e; }
}

const writeManifest = (dir, m) => writeFileSync(path.join(dir, 'manifest.json'), `${JSON.stringify(m, null, 2)}\n`);

// A new stamp folder, with -2, -3 added when the name is taken. Made without `recursive`, which never
// fails on a folder that exists, so two undos in one second never share one.
function newStampDir(setup, date) {
  const base = path.join(setup, REMOVED, stampOf(date));
  mkdirSync(path.dirname(base), { recursive: true });
  for (let n = 1; ; n += 1) {
    const dir = n === 1 ? base : `${base}-${n}`;
    try {
      mkdirSync(dir);
      return dir;
    } catch (e) {
      if (e.code !== 'EEXIST') throw e;
    }
  }
}

// Carries out the undo plans, in three steps: every file of every plan moves to adoption/removed/<stamp>/,
// then every folder of every plan goes, deepest first, only when empty and not a link, and never a folder
// the record does not name; then the record. The stamp folder is made at the first change, with the record
// as it was (installed.json) and manifest.json: each moved file's path, hash and item, written before its
// move, each removed folder, and the hash of the record as the undo leaves it, kept current. An item is
// recorded UNDONE only when nothing of it is kept; a plugin entry only when `pluginList`, what
// `claude plugin list --json` printed after the uninstall, no longer lists it. An error carries the stamp.
export function undoItems(setup, ids, { kit = KIT, home = os.homedir(), today, pluginList, now = () => new Date(), move = moveFile } = {}) {
  refuseKit(setup, kit);
  const plans = undoPlans(setup, ids, { kit, home });
  const recordFile = path.join(setup, RECORD);
  const when = today ? { today } : {};
  const manifest = { format: 1, items: plans.map((p) => p.id), files: [], folders: [], record: null };
  let dir = null;
  const open = () => {
    if (dir) return;
    dir = newStampDir(setup, now());
    copyFileSync(recordFile, path.join(dir, 'installed.json'));
    manifest.record = sha256(readFileSync(recordFile));
    writeManifest(dir, manifest);
  };
  const results = new Map(plans.map((p) => [p.id, { id: p.id, removed: [], keep: [...p.keep], commands: p.commands, undone: false }]));
  const gone = (abs, id) => { open(); rmdirSync(abs); manifest.folders.push({ path: stored(setup, abs, home), item: id }); };
  try {
    for (const plan of plans) {
      for (const p of plan.remove) {
        open();
        const abs = resolved(setup, p, home);
        const entry = { path: p, sha256: sha256(readFileSync(abs)), item: plan.id, at: aside(p) };
        manifest.files.push(entry);
        writeManifest(dir, manifest);
        move(abs, path.join(dir, entry.at), entry.sha256);
        results.get(plan.id).removed.push(p);
      }
    }
    const folders = plans.flatMap((plan) => plan.folders.map((d) => ({ ...d, id: plan.id }))).sort((a, b) => b.path.length - a.path.length);
    for (const { path: d, how, id } of folders) {
      const r = results.get(id);
      const abs = resolved(setup, d, home);
      if (!existsSync(abs)) continue;
      if (throughLink(setup, abs, home)) { r.keep.push({ name: `${d}/`, why: 'a link, or reached through one' }); continue; }
      // Inside a folder the install created, its own empty subfolders go first.
      if (how === 'created') for (const sub of foldersIn(abs)) if (readdirSync(sub).length === 0) gone(sub, id);
      if (readdirSync(abs).length) { r.keep.push({ name: `${d}/`, why: `not empty: it holds ${readdirSync(abs).slice(0, 3).join(', ')}, which the record does not list` }); continue; }
      gone(abs, id);
      r.removed.push(`${d}/`);
    }
    if (dir) writeManifest(dir, manifest);
    for (const plan of plans) {
      const r = results.get(plan.id);
      if (plan.plugin) {
        const { plugin: name, scope } = plan.plugin;
        const why = pluginList === undefined ? `run ${plan.commands[0]} in the setup folder, then undo again with --plugins-json <a file holding what \`claude plugin list --json\` prints there>`
          : pluginListed(pluginList, plan.plugin, setup) ? `${name} is still installed (${scope} scope): run ${plan.commands[0]} in the setup folder` : null;
        if (why) { r.keep.push({ name, why }); continue; }
      } else if (r.keep.length) continue;
      open();
      recordItem(setup, { id: plan.id, decision: 'UNDONE' }, { kit, home, ...when });
      manifest.record = sha256(readFileSync(recordFile));
      writeManifest(dir, manifest);
      r.undone = true;
    }
  } catch (e) {
    if (dir) e.stamp = path.basename(dir);
    throw e;
  }
  return { stamp: dir ? path.basename(dir) : null, items: plans.map((p) => results.get(p.id)) };
}

export function undoItem(setup, id, opts) {
  const { stamp, items: [one] } = undoItems(setup, [id], opts);
  return { ...one, stamp };
}

// Puts back what an undo moved aside: its folders, its files and the record as it was. It checks first, and
// moves nothing, when a file is where one would go back, when a path is a link or runs through one, when an
// entry's place in the stamp folder is not where an undo puts it, and when the record changed since the undo
// (a later record would be lost: undos are restored newest first). Without `yes` it only says what it would
// do. A file already back with its hash is left as it is. A plugin the record gives back is not installed
// again: `commands` holds the install command for each.
export function restoreRemoved(setup, stamp, { home = os.homedir(), yes = false } = {}) {
  if (!/^\d{8}-\d{6}(-\d+)?$/.test(String(stamp))) throw new BadInput(`a stamp is the name of a folder in ${REMOVED}/, such as 20261202-140509, not "${stamp}"`);
  const dir = path.join(setup, REMOVED, stamp);
  if (!existsSync(path.join(dir, 'manifest.json'))) throw new BadInput(`no undo ${stamp} in ${REMOVED}/`);
  const m = readJson(path.join(dir, 'manifest.json'), `${REMOVED}/${stamp}/manifest.json`);
  const record = path.join(setup, RECORD);
  const refused = [];
  const now = existsSync(record) ? sha256(readFileSync(record)) : null;
  const before = readFileSync(path.join(dir, 'installed.json'));
  if (now !== m.record && now !== sha256(before)) refused.push({ path: RECORD, why: 'the record changed since the undo: restoring it would lose what was recorded since (restore a newer undo first, if there is one)' });
  const files = [];
  for (const f of m.files) {
    const abs = resolved(setup, f.path, home);
    const copy = path.join(dir, f.at);
    const back = existsSync(abs) && statSync(abs).isFile() && sha256(readFileSync(abs)) === f.sha256;
    if (f.at !== aside(f.path)) refused.push({ path: f.path, why: 'its place in the stamp folder is not where an undo puts it' });
    else if (back) continue;
    else if (!existsSync(copy)) refused.push({ path: f.path, why: 'its copy is not in the stamp folder' });
    else if (throughLink(setup, abs, home)) refused.push({ path: f.path, why: 'a link' });
    else if (lstatOrNull(abs)) refused.push({ path: f.path, why: 'taken' });
    else files.push({ ...f, abs, copy });
  }
  const folders = [...m.folders].reverse().filter((d) => !isDir(resolved(setup, d.path, home)));
  for (const d of folders) {
    const abs = resolved(setup, d.path, home);
    if (throughLink(setup, abs, home)) refused.push({ path: `${d.path}/`, why: 'a link' });
    else if (lstatOrNull(abs)) refused.push({ path: `${d.path}/`, why: 'taken' });
  }
  // Each plugin entry the record gives back that the undo had recorded UNDONE.
  const was = JSON.parse(before.toString('utf8')).items || [];
  const nowItems = now === null ? [] : readRecord(setup).items;
  const commands = was.filter((it) => it.plugin && it.decision === 'ADOPT' && nowItems.some((x) => x.id === it.id && x.decision === 'UNDONE'))
    .map((it) => `claude plugin install ${it.plugin} --scope ${it.scope}`);
  const out = { stamp, files: files.map((f) => f.path), folders: folders.map((d) => `${d.path}/`), refused, commands, done: false };
  if (refused.length || !yes) return out;
  for (const d of folders) mkdirSync(resolved(setup, d.path, home), { recursive: true });
  for (const f of files) moveFile(f.copy, f.abs, f.sha256);
  writeFileSync(record, before);
  return { ...out, done: true };
}

function lstatOrNull(abs) {
  try { return lstatSync(abs); } catch { return null; }
}


const TAKEN = { ADOPT: 'adopted', ADAPT: 'adapted', FOLD: 'folded' };

// A receipt with nothing private in it: kit item ids, counts and a duration only.
export function receipt(setup, { kit = KIT } = {}) {
  const rec = readRecord(setup);
  const known = kitHashes(kit);
  const inKit = rec.items.filter((it) => known.has(it.id));
  const outside = rec.items.length - inKit.length;
  const count = (d) => rec.items.filter((it) => it.decision === d).length;
  const versions = [...new Set(rec.items.map((it) => it.kitVersion).filter(Boolean))];
  const taken = inKit.filter((it) => TAKEN[it.decision]).map((it) => `${it.id} (${TAKEN[it.decision]}${it.plugin ? ' as a plugin' : ''})`);
  const skipped = inKit.filter((it) => it.decision === 'SKIP').map((it) => it.id);
  const failed = inKit.filter((it) => it.check === 'fail').map((it) => it.id);
  const failedOutside = rec.items.filter((it) => it.check === 'fail').length - failed.length;
  const checks = (r) => rec.items.filter((it) => it.check === r).length;
  const files = rec.items.reduce((n, it) => n + it.files.length, 0);
  const keys = rec.items.reduce((n, it) => n + it.settings.length, 0);
  const dir = path.join(setup, 'adoption');
  const docs = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.md') && f !== 'receipt.md') : [];
  const times = docs.map((f) => statSync(path.join(dir, f)).mtime.getTime()).sort((a, b) => a - b);
  const minutes = times.length > 1 ? Math.round((times.at(-1) - times[0]) / 60000) : null;
  const notes = docs.filter((f) => /^handoff-.*\.md$/.test(f)).length;
  return [
    '## Adoption receipt', '',
    `- Kit: ${kitVersion(kit) || 'unknown'}${versions.length ? ` (installs recorded under ${versions.join(', ')})` : ''}.`,
    `- Items recorded: ${rec.items.length}. Adopted ${count('ADOPT')}, adapted ${count('ADAPT')}, folded ${count('FOLD')}, skipped ${count('SKIP')}, undone ${count('UNDONE')}. From outside the kit: ${outside}, not named here.`,
    `- Kit items taken: ${taken.join(', ') || 'none'}.`,
    `- Kit items skipped: ${skipped.join(', ') || 'none'}.`,
    `- Checks: ${checks('pass')} passed, ${checks('fail')} failed${failed.length || failedOutside ? ` (${[failed.join(', '), failedOutside ? `${failedOutside} from outside the kit` : ''].filter(Boolean).join(', and ')})` : ''}, ${checks('pending')} pending.`,
    `- Written: ${plural(files, 'file')} and ${plural(keys, 'settings key')}.`,
    `- Time: ${minutes === null ? 'not known (fewer than two files in adoption/)' : `about ${minutes} minutes between the earliest and the latest last change of the files in adoption/ (an estimate: a pause, or a later note, counts too)`}.`,
    `- Sittings: ${plural(notes, 'handoff note')} in adoption/.`,
    '',
  ].join('\n');
}

function main(argv) {
  const [cmd, setupArg, ...rest] = argv;
  const usage = 'usage: node tools/installed.mjs record|checked|check|receipt|undo|restore|where|plugin <setup> ... (see the header of tools/installed.mjs)';
  if (!cmd || !setupArg) throw new BadInput(usage);
  const setup = path.resolve(setupArg);
  if (!isDir(setup)) throw new BadInput(`not a folder: ${setupArg}`);
  refuseKit(setup, KIT);
  if (cmd === 'record') {
    const [id, decision, ...opts] = rest;
    const lists = { '--created': [], '--edited': [], '--made': [], '--setting': [] };
    const single = { '--plugin': undefined, '--plugin-version': undefined, '--scope': undefined };
    for (let i = 0; i < opts.length; i += 2) {
      if (opts[i + 1] === undefined) throw new BadInput(`unknown or empty option: ${opts[i]}`);
      if (Object.hasOwn(lists, opts[i])) lists[opts[i]].push(opts[i + 1]);
      else if (Object.hasOwn(single, opts[i]) && single[opts[i]] === undefined) single[opts[i]] = opts[i + 1];
      else throw new BadInput(`unknown or repeated option: ${opts[i]}`);
    }
    const e = recordItem(setup, { id, decision, created: lists['--created'], edited: lists['--edited'], made: lists['--made'], settings: lists['--setting'],
      plugin: single['--plugin'], pluginVersion: single['--plugin-version'], scope: single['--scope'] });
    const c = e.files.filter((f) => f.how === 'created').length;
    const what = e.plugin ? `the plugin ${e.plugin} ${e.pluginVersion} (${e.scope} scope)`
      : `${plural(e.files.length, 'file')} (${c} created, ${e.files.length - c} edited), ${plural(e.settings.length, 'settings key')}`;
    console.log(`recorded ${e.id}: ${e.decision}, ${what}, kit ${e.kitVersion || 'version unknown'}${e.kitHash ? '' : ', no kit hash'}`);
    return 0;
  }
  if (cmd === 'plugin-of') {
    // For the check blocks' entry helper: the plugin an item is recorded as, exit 1 when it is not one.
    const it = readRecord(setup).items.find((x) => x.id === rest[0]);
    if (!it?.plugin) return 1;
    console.log(it.plugin);
    return 0;
  }
  if (cmd === 'plugin') {
    // For a card's check block: reads `claude plugin list --json` on stdin. Exit 0 with the path, 1 when
    // not installed, 3 when there was no list to read (no claude, or it failed).
    let list;
    try { list = JSON.parse(readFileSync(0, 'utf8')); } catch { list = null; }
    if (!Array.isArray(list)) {
      if (process.env[UNRUN_ENV]) writeFileSync(process.env[UNRUN_ENV], `${rest[0] || ''}\n`, { flag: 'a' });
      console.log(COULD_NOT_RUN);
      console.error(`${COULD_NOT_RUN}: claude plugin list --json printed no list (is Claude Code installed?)`);
      return 3;
    }
    const where = pluginPath(list, rest[0] || '');
    console.log(where || 'not installed');
    return where ? 0 : 1;
  }
  if (cmd === 'checked') {
    const it = setCheck(setup, rest[0], rest[1]);
    console.log(`${it.id}: check ${it.check}`);
    return 0;
  }
  if (cmd === 'check') {
    const ids = [];
    let pluginList;
    for (let i = 0; i < rest.length; i += 1) {
      if (rest[i] === '--plugins-json' && rest[i + 1] !== undefined) {
        pluginList = readJson(path.resolve(rest[i + 1]), rest[i + 1]);
        if (!Array.isArray(pluginList)) throw new BadInput('the plugin list is not what `claude plugin list --json` prints (an array)');
        i += 1;
      } else if (rest[i].startsWith('-')) throw new BadInput(`check takes item ids and --plugins-json <file>, not ${rest[i]}`);
      else ids.push(rest[i]);
    }
    const result = checkSetup(setup, { ids, pluginList });
    console.log(checkText(result, { all: ids.length > 0 }));
    return result.clean ? 0 : 1;
  }
  if (cmd === 'where') {
    console.log(whereFile(setup, rest[0], rest[1] || ''));
    return 0;
  }
  if (cmd === 'undo') {
    const ids = [];
    let all = false;
    let yes = false;
    let pluginList;
    for (let i = 0; i < rest.length; i += 1) {
      if (rest[i] === '--yes') yes = true;
      else if (rest[i] === '--all') all = true;
      else if (rest[i] === '--plugins-json' && rest[i + 1] !== undefined) { pluginList = readJson(path.resolve(rest[i + 1]), rest[i + 1]); i += 1; } else if (rest[i].startsWith('-')) throw new BadInput(`unknown option: ${rest[i]}`);
      else ids.push(rest[i]);
    }
    if (all === (ids.length > 0)) throw new BadInput('undo takes one or more item ids, or --all');
    if (!yes) {
      for (const plan of undoPlans(setup, all ? undefined : ids)) {
        console.log(`${plan.id}:`);
        for (const p of plan.remove) console.log(`  remove: ${p}`);
        for (const d of plan.folders) console.log(`  remove once empty: ${d.path}/`);
        for (const k of plan.keep) console.log(`  kept: ${k.name}: ${k.why}`);
        for (const c of plan.commands) console.log(`  run in the setup folder: ${c}`);
      }
      console.log('nothing removed: add --yes, after their yes');
      return 0;
    }
    const restoreLine = (stamp, what) => `${what} ${REMOVED}/${stamp}/; to put it back: node tools/installed.mjs restore "${setup}" ${stamp} --yes`;
    let done;
    try {
      done = undoItems(setup, all ? undefined : ids, { pluginList });
    } catch (e) {
      if (e.stamp) console.log(restoreLine(e.stamp, 'stopped part way; moved aside so far to'));
      throw e;
    }
    for (const it of done.items) {
      console.log(`${it.id}:`);
      for (const p of it.removed) console.log(p.endsWith('/') ? `  removed, empty: ${p}` : `  moved aside: ${p}`);
      for (const k of it.keep) console.log(`  kept: ${k.name}: ${k.why}`);
      console.log(it.undone ? `${it.id}: recorded as UNDONE` : `${it.id}: not recorded as undone yet: ${it.keep.length} kept for ${it.commands.length ? 'the command above' : 'the card\'s Undo'}`);
    }
    console.log(done.stamp ? restoreLine(done.stamp, 'moved aside to') : 'nothing moved or recorded');
    // A plugin entry not shown gone is not undone: exit 1, so a card's Undo does not read it as done.
    return done.items.some((it) => it.commands.length && !it.undone) ? 1 : 0;
  }
  if (cmd === 'restore') {
    const [stamp, flag] = rest;
    if (flag !== undefined && flag !== '--yes') throw new BadInput(`unknown option: ${flag}`);
    const r = restoreRemoved(setup, stamp, { yes: flag === '--yes' });
    for (const x of r.refused) console.log(`  ${x.why}: ${x.path}`);
    if (r.refused.length) { console.log('nothing moved'); return 1; }
    for (const d of r.folders) console.log(`  make folder: ${d}`);
    for (const p of r.files) console.log(`  put back: ${p}`);
    for (const c of r.commands) {
      // The undo took a kit plugin out of the setup's snapshot too, and maybe its marketplace: its card's plugin
      // steps write it again, after a new scan, and install and check it; the restore already put its record back.
      const kit = new RegExp(`^claude plugin install ([^@\\s]+)@(${SNAPSHOT_MARKETPLACE}|${KIT_MARKETPLACE}) `).exec(c);
      if (kit?.[2] === SNAPSHOT_MARKETPLACE) console.log(`  run plugin steps 1 to 4 of cards/pack-${kit[1]}.md, without step 4's record (the restore put it back): the undo took ${kit[1]} out of the snapshot`);
      // A record from before the rename names the kit's own marketplace, which installs from the kit folder
      // unscanned once that folder is added: the card's steps install it from the snapshot and record it anew.
      else if (kit) console.log(`  run plugin steps 1 to 4 of cards/pack-${kit[1]}.md, its record included: the record names ${kit[1]}@${KIT_MARKETPLACE}, the kit's own marketplace, never installed from`);
      else console.log(`  run in the setup folder: ${c}`);
    }
    console.log(r.done ? `restored ${stamp}: ${plural(r.files.length, 'file')}, ${plural(r.folders.length, 'folder')}, and the record as it was${r.commands.length ? `; the record says ${plural(r.commands.length, 'plugin is', 'plugins are')} installed again: follow the line${r.commands.length === 1 ? '' : 's'} above` : ''}` : 'nothing moved: add --yes, after their yes');
    return 0;
  }
  if (cmd === 'receipt') {
    process.stdout.write(receipt(setup));
    return 0;
  }
  throw new BadInput(usage);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (e) {
    // Every failure is 2, never 1, which means "changed": a bad record, a file that cannot be read.
    console.error(`error: ${e.message}`);
    process.exitCode = 2;
  }
}
