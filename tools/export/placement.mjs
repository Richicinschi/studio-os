// tools/export/placement.mjs
// Where each file of a kit item goes, as vet-and-adopt's copy rules place it: [kit path, path under a scope
// root] pairs. The scope root is `.claude/` in a person's setup (the install cycle) and the plugin's own
// folder in a plugin (plugins.mjs), so both read the one rule. A folder pair copies the whole folder.
//   skill:  the skill's folder to skills/<id>
//   agent:  the file to agents/<id>.md
//   pack:   the entry SKILL.md and its skills/ to skills/<id>/, each stub to skills/<stub>/SKILL.md, each
//           agent to agents/; the pack's SOURCE.md is the kit's record and stays in the kit.
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';

const names = (kit, rel, pick) => (existsSync(path.join(kit, rel))
  ? readdirSync(path.join(kit, rel), { withFileTypes: true }).filter(pick).map((e) => e.name).sort() : []);

// The catalog file a plugin file was copied from, by placement's pack rule read backwards; null for what the
// plugin build writes itself (README.md, .claude-plugin/plugin.json) and for any other path.
export function packSource(rel) {
  const m = /^plugins\/([^/]+)\/(.+)$/.exec(rel);
  if (!m) return null;
  const [, id, rest] = m;
  if (rest.startsWith('agents/')) return `catalog/packs/${id}/${rest}`;
  const s = /^skills\/([^/]+)\/(.+)$/.exec(rest);
  if (!s) return null;
  if (s[1] === id) return `catalog/packs/${id}/${s[2]}`;
  return s[2] === 'SKILL.md' ? `catalog/packs/${id}/stubs/${s[1]}/SKILL.md` : null;
}

export function placement(kind, id, kit) {
  if (kind === 'skill') return [[`catalog/skills/${id}`, `skills/${id}`]];
  if (kind === 'agent') return [[`catalog/agents/${id}.md`, `agents/${id}.md`]];
  if (kind !== 'pack') throw new Error(`placement: unknown kind ${kind}`);
  const root = `catalog/packs/${id}`;
  const out = [[`${root}/SKILL.md`, `skills/${id}/SKILL.md`]];
  if (existsSync(path.join(kit, root, 'skills'))) out.push([`${root}/skills`, `skills/${id}/skills`]);
  for (const stub of names(kit, `${root}/stubs`, (e) => e.isDirectory())) out.push([`${root}/stubs/${stub}/SKILL.md`, `skills/${stub}/SKILL.md`]);
  for (const a of names(kit, `${root}/agents`, (e) => e.isFile() && e.name.endsWith('.md'))) out.push([`${root}/agents/${a}`, `agents/${a}`]);
  return out;
}
