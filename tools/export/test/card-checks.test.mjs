// tools/export/test/card-checks.test.mjs
// Public issue #32: every card's check block, run by tools/check-setup.mjs on a setup that is right and on
// one that is wrong. A right setup passes; a wrong one fails. Both front doors are tried where a block
// reads "the front door": AGENTS.md, and CLAUDE.md alone. A card that gains a block gains a case here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkItems, checkItemsText, parseChecks } from '../../check-setup.mjs';
import { recordItem } from '../../installed.mjs';

const KIT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const VAULT_RULE = 'Vault rule: never shorten or delete a memory line; copy it word for word into memory/vault/MEMORY-VAULT.md first, check it landed, then leave a pointer.';

// A rule folded into the front door: right with the words in AGENTS.md or in CLAUDE.md alone, wrong without them.
const frontDoorRule = (words) => ({
  right: [{ files: { 'AGENTS.md': `# Rules\n\n- ${words}\n`, 'CLAUDE.md': '@AGENTS.md\n' }, edited: ['AGENTS.md'] },
    { files: { 'CLAUDE.md': `# Rules\n\n- ${words}\n` }, edited: ['CLAUDE.md'] }],
  wrong: [{ files: { 'AGENTS.md': '# Rules\n\n- Nothing about it.\n' }, edited: ['AGENTS.md'] }],
});

const CASES = {
  'front-door': {
    right: [{ files: { 'AGENTS.md': '# Rules\n', 'CLAUDE.md': '@AGENTS.md\n' }, created: ['AGENTS.md', 'CLAUDE.md'] }],
    wrong: [{ files: { 'AGENTS.md': '# Rules\n', 'CLAUDE.md': '# My own notes\n' }, created: ['AGENTS.md', 'CLAUDE.md'] }],
  },
  'grant-ledger': {
    right: [{ files: { 'grants.md': '# Grants\n\n| Date | Act | Target | Your words | Reference |\n|---|---|---|---|---|\n' }, created: ['grants.md'] }],
    wrong: [{ files: { 'grants.md': '# Grants\n\n| Date | What |\n' }, created: ['grants.md'] }],
  },
  'rules-audit': {
    right: [{ files: { 'audit/rules-audit-brief.md': '# Brief\n\nRead every rule in ~/setup.\n' }, created: ['audit/rules-audit-brief.md'] }],
    wrong: [{ files: { 'audit/rules-audit-brief.md': '# Brief\n\nRead every rule in <your setup>.\n' }, created: ['audit/rules-audit-brief.md'] }],
  },
  vault: {
    right: [
      { files: { 'memory/vault/MEMORY-VAULT.md': '# Vault\n', 'AGENTS.md': `# Rules\n\n${VAULT_RULE}\n`, 'memory/MEMORY.md': `# Memory\n\n${VAULT_RULE}\n` }, created: ['memory/vault/MEMORY-VAULT.md'], edited: ['AGENTS.md', 'memory/MEMORY.md'] },
      { files: { 'memory/vault/MEMORY-VAULT.md': '# Vault\n', 'CLAUDE.md': `# Rules\n\n${VAULT_RULE}\n`, 'memory/MEMORY.md': `# Memory\n\n${VAULT_RULE}\n` }, created: ['memory/vault/MEMORY-VAULT.md'], edited: ['CLAUDE.md', 'memory/MEMORY.md'] },
    ],
    wrong: [{ files: { 'memory/vault/MEMORY-VAULT.md': '# Vault\n', 'AGENTS.md': `# Rules\n\n${VAULT_RULE}\n`, 'memory/MEMORY.md': '# Memory\n\nAbout the vault.\n' }, created: ['memory/vault/MEMORY-VAULT.md'], edited: ['AGENTS.md', 'memory/MEMORY.md'] }],
  },
  worktrees: frontDoorRule('Work on a branch in a git worktree of its own, never by switching the shared checkout.'),
  'commit-and-pr-writing': frontDoorRule('A commit message says why; a PR body says what was verified.'),
  'long-jobs-in-containers': frontDoorRule('A job of more than a few minutes runs in a named container.'),
  'merge-commit-only': frontDoorRule('Merge with a merge commit; never squash.'),
  'project-registry': frontDoorRule('The projects are listed in PROJECTS.md.'),
  'decision-log': {
    right: [{ files: { 'decisions/DECISIONS.md': '# Decisions\n\n## 2026-11-26: Keep the vault\n\nStatus: accepted\n' }, created: ['decisions/DECISIONS.md'] }],
    wrong: [{ files: { 'decisions/DECISIONS.md': '# Decisions\n\nNone yet.\n' }, created: ['decisions/DECISIONS.md'] }],
  },
  'git-guardrails': {
    right: [{ copy: { 'catalog/skills/git-guardrails/scripts': '.claude/hooks/git-guardrails' }, created: ['.claude/hooks/git-guardrails'] }],
    // A guard copied without rules.mjs beside it refuses every command that names git, git status too.
    wrong: [{ copy: { 'catalog/skills/git-guardrails/scripts': '.claude/hooks/git-guardrails' }, drop: ['.claude/hooks/git-guardrails/rules.mjs'], created: ['.claude/hooks/git-guardrails'] }],
  },
};

// A skill or agent card's block reads the installed copy's name and description lines: right as the kit
// ships it, wrong with its name changed, as Claude Code would then list it under another name.
// Practices with something on disk to read. A setup with `git` is a repository, with those settings.
CASES['git-hooks'] = {
  right: [{ copy: { 'templates/git-hooks': 'git-hooks' }, created: ['git-hooks'] }],
  wrong: [
    // Without check-staged.mjs, pre-commit cannot run, so even a plain commit fails and the canary stops.
    { copy: { 'templates/git-hooks': 'git-hooks' }, drop: ['git-hooks/check-staged.mjs'], created: ['git-hooks'] },
    // Hooks that let a conflict marker through: the canary prints FAIL lines and exits 1.
    { copy: { 'templates/git-hooks': 'git-hooks' }, files: { 'git-hooks/check-staged.mjs': 'process.exit(0);\n' }, created: ['git-hooks'] },
    // The canary not in the record: node is given no file, which is a failure, never an exit 0.
    { copy: { 'templates/git-hooks': 'git-hooks' }, created: ['git-hooks/pre-commit'] },
  ],
};
CASES['never-share-list'] = {
  right: [
    { git: {}, files: { '.gitignore': 'git-hooks/never-share.local.txt\n', 'git-hooks/never-share.local.txt': 'acme\n' }, created: ['git-hooks/never-share.local.txt'], edited: ['.gitignore'] },
    { files: { 'git-hooks/never-share.local.txt': 'acme\n' }, created: ['git-hooks/never-share.local.txt'] },
  ],
  wrong: [{ git: {}, files: { '.gitignore': 'other.txt\n', 'git-hooks/never-share.local.txt': 'acme\n' }, created: ['git-hooks/never-share.local.txt'], edited: ['.gitignore'] }],
};
CASES['signed-commits'] = {
  right: [{ git: { 'commit.gpgsign': 'true' }, files: { 'notes.md': 'x\n' }, edited: ['notes.md'] }, { git: { 'commit.gpgsign': 'yes' }, files: { 'notes.md': 'x\n' }, edited: ['notes.md'] }],
  wrong: [{ git: { 'commit.gpgsign': 'false' }, files: { 'notes.md': 'x\n' }, edited: ['notes.md'] }],
};
CASES['memory-index'] = {
  right: [
    { files: { 'memory/MEMORY.md': '# Memory\n', 'AGENTS.md': '# Rules\n\n- Read memory/MEMORY.md at the start.\n' }, created: ['memory/MEMORY.md'], edited: ['AGENTS.md'] },
    { files: { 'NOTES.md': '# Notes\n', 'CLAUDE.md': '# Rules\n\n- Read NOTES.md at the start.\n' }, created: ['NOTES.md'], edited: ['CLAUDE.md'] },
    // The line was there already, so the item recorded no front door: the setup's own is read.
    { files: { 'memory/MEMORY.md': '# Memory\n', 'AGENTS.md': '# Rules\n\n- Read memory/MEMORY.md at the start.\n' }, created: ['memory/MEMORY.md'] },
  ],
  wrong: [{ files: { 'memory/MEMORY.md': '# Memory\n', 'AGENTS.md': '# Rules\n\n- Nothing about memory.\n' }, created: ['memory/MEMORY.md'], edited: ['AGENTS.md'] }],
};
// handoff's block reads step 3's rule in the front door, with the skill installed.
CASES.handoff = {
  right: [{ copy: { 'catalog/skills/handoff': '.claude/skills/handoff' }, files: { 'AGENTS.md': '# Rules\n\n- At a session\'s end, write a note in handoffs/.\n' }, created: ['.claude/skills/handoff'], edited: ['AGENTS.md'] }],
  wrong: [{ copy: { 'catalog/skills/handoff': '.claude/skills/handoff' }, files: { 'AGENTS.md': '# Rules\n\n- Nothing about notes.\n' }, created: ['.claude/skills/handoff'], edited: ['AGENTS.md'] }],
};
const kitDirs = (r) => readdirSync(path.join(KIT, r), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);
const renamed = (id) => `---\nname: ${id}-renamed\ndescription: Something else.\n---\n`;
for (const id of kitDirs('catalog/skills').filter((x) => !CASES[x])) {
  const copy = { [`catalog/skills/${id}`]: `.claude/skills/${id}` };
  CASES[id] = {
    right: [{ copy, created: [`.claude/skills/${id}`] }],
    wrong: [{ copy, files: { [`.claude/skills/${id}/SKILL.md`]: renamed(id) }, created: [`.claude/skills/${id}`] }],
  };
}
for (const id of readdirSync(path.join(KIT, 'catalog/agents')).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3))) {
  const copy = { [`catalog/agents/${id}.md`]: `.claude/agents/${id}.md` };
  CASES[id] = {
    right: [{ copy, created: [`.claude/agents/${id}.md`] }],
    wrong: [{ copy, files: { [`.claude/agents/${id}.md`]: renamed(id) }, created: [`.claude/agents/${id}.md`] }],
  };
}

// A domain card's block reads the entry on either route: a copy, or the plugin's copy, which a stand-in
// claude lists (a setup with `plugin`).
for (const id of kitDirs('catalog/packs')) {
  const copy = { [`catalog/packs/${id}`]: `.claude/skills/${id}` };
  CASES[`pack-${id}`] = {
    right: [{ copy, created: [`.claude/skills/${id}`] }, { plugin: id }],
    wrong: [{ copy, files: { [`.claude/skills/${id}/SKILL.md`]: renamed(id) }, created: [`.claude/skills/${id}`] }, { plugin: id, disabled: true }, { plugin: id, outside: true }],
  };
}

// The plugin route: the entry where the plugin holds it, a stand-in claude listing it, and a plugin entry
// in the record. Returns a function that puts STUDIO_OS_TEST_CLAUDE back.
function pluginSetup(setup, id, { disabled = false, outside = false } = {}) {
  const base = path.dirname(setup);
  // Where a kit plugin loads from when it is installed right: its folder in the setup's snapshot. Outside it
  // (a marketplace repointed to the kit folder), the card's block still finds the entry, and the check fails.
  const install = outside ? path.join(base, `plugin-${id}`) : path.join(setup, 'adoption/plugins/plugins', id);
  const fwd = (p) => p.split(path.sep).join('/');
  mkdirSync(path.join(install, 'skills', id), { recursive: true });
  cpSync(path.join(KIT, 'catalog/packs', id, 'SKILL.md'), path.join(install, 'skills', id, 'SKILL.md'));
  // As a marketplace added from a local folder lists it: loaded in place from readFromFolder, with an
  // installPath under the cache that no session reads (here empty).
  const cache = path.join(base, `cache-${id}`);
  mkdirSync(cache);
  writeFileSync(path.join(base, `list-${id}.json`), JSON.stringify([{ id: `${id}@my-studio-os`, scope: 'user', enabled: !disabled, installPath: cache, readFromFolder: install }]));
  const claude = path.join(base, `claude-${id}`);
  writeFileSync(claude, `#!/bin/sh\ncat '${fwd(path.join(base, `list-${id}.json`))}'\n`);
  chmodSync(claude, 0o755);
  recordItem(setup, { id: `pack-${id}`, decision: 'ADOPT', plugin: `${id}@my-studio-os`, pluginVersion: '4.0.0' }, { kit: KIT });
  const saved = process.env.STUDIO_OS_TEST_CLAUDE;
  process.env.STUDIO_OS_TEST_CLAUDE = fwd(claude);
  return () => { if (saved === undefined) delete process.env.STUDIO_OS_TEST_CLAUDE; else process.env.STUDIO_OS_TEST_CLAUDE = saved; };
}

test('every card with a check block has a right and a wrong setup here', () => {
  const withBlocks = readdirSync(path.join(KIT, 'cards')).filter((f) => f.endsWith('.md'))
    .filter((f) => parseChecks(readFileSync(path.join(KIT, 'cards', f), 'utf8')).steps.length).map((f) => f.slice(0, -3)).sort();
  assert.deepEqual(withBlocks, Object.keys(CASES).sort());
});

for (const [card, { right, wrong }] of Object.entries(CASES)) {
  for (const [want, setups] of [['pass', right], ['fail', wrong]]) {
    setups.forEach((s, n) => {
      test(`${card}: setup ${want === 'pass' ? 'right' : 'wrong'} ${n + 1} ${want}es its check block`, async (t) => {
        const base = mkdtempSync(path.join(os.tmpdir(), 'kit-card-check-'));
        t.after(() => rmSync(base, { recursive: true, force: true }));
        const setup = path.join(base, 'setup');
        mkdirSync(setup);
        if (s.git) {
          for (const args of [['init', '-q'], ...Object.entries(s.git).map(([k, v]) => ['config', k, v])]) {
            assert.equal(spawnSync('git', ['-C', setup, ...args], { encoding: 'utf8' }).status, 0, `git ${args.join(' ')}`);
          }
        }
        // Copies first, so a file written here can stand in for a copied one.
        for (const [from, to] of Object.entries(s.copy || {})) cpSync(path.join(KIT, from), path.join(setup, to), { recursive: true });
        for (const [rel, text] of Object.entries(s.files || {})) {
          mkdirSync(path.dirname(path.join(setup, rel)), { recursive: true });
          writeFileSync(path.join(setup, rel), text);
        }
        for (const rel of s.drop || []) rmSync(path.join(setup, rel));
        if (s.plugin) t.after(pluginSetup(setup, s.plugin, s));
        else recordItem(setup, { id: card, decision: 'ADOPT', created: s.created || [], edited: s.edited || [] }, { kit: KIT });
        const [result] = await checkItems(setup, { kit: KIT, ids: [card] });
        assert.ok(result.steps.length > 0, 'the block ran');
        assert.equal(result.status, want, checkItemsText([result]));
      });
    });
  }
}
