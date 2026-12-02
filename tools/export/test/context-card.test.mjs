import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { splitFrontmatter } from '../frontmatter.mjs';
const KIT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const read = (r) => readFileSync(path.join(KIT, r), 'utf8').replace(/\r\n/g, '\n');
const flat = (s) => s.replace(/\s+/g, ' ');
const D = '.claude/skills/drill-to-adopt';
const description = () => flat(splitFrontmatter(read(`${D}/SKILL.md`)).raw).toLowerCase();
const tokens = (files) => Math.ceil(files.reduce((n, f) => n + readFileSync(path.join(KIT, f)).length, 0) / 4);
// Every sentence stands in the text, word for word once line breaks are spaces: a rule that is weakened or dropped goes red.
const has = (text, sentences) => { for (const s of sentences) assert.ok(text.includes(s), `missing: ${s}`); };
// The sentences stand in this order.
const inOrder = (text, marks) => { let last = -1; for (const s of marks) { const at = text.indexOf(s); assert.ok(at > last, `missing or out of order: ${s}`); last = at; } };
test('the card claims only what was measured', () => {
  const card = read('cards/context-habits.md');
  const item = flat(card.split('- **Handing over, measured once.**')[1]?.split('\n- **')[0] || '');
  has(item, ['Since 29 November 2026 the studio writes a handoff note and starts a fresh session instead of compacting in Claude Code', 'The studio\'s count, before and after, found nothing it can claim', 'a main-session handover cost about $2.32 (median) and a compaction $2.06 to $3.84', 'API-equivalent', 'upper estimates that hold some ordinary work', '62 compactions in the 6 days before, none in the 43 hours after', 'The verdict was "not known yet": the two periods did different work, the cost per merged change swings widely from day to day, and each cause is a candidate, not a finding.', '14 December 2026', 'the kit does not say that handing over costs less or works better', 'on claude.ai the same note opens a new chat', '`/compact` stays available']);
  assert.ok(!/cheaper|\bsaves?\b|faster/i.test(item));
  assert.ok(item.trim().split(/\s+/).length + 4 <= 150);
});
test('/compact stands where it stood, and the card\'s date is not bumped for one item', () => {
  const card = read('cards/context-habits.md');
  has(card, ['`/compact` at a natural break, with a line saying what to keep', '- **`/compact` after a long break costs the most.**', 'checked: 2026-11-02']);
});
