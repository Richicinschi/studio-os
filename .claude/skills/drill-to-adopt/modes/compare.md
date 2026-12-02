## Compare mode: same, partly, missing

When they say "compare my setup with the kit": for someone who built a setup already. You show, for each
practice of the kit, whether theirs does the same, part of it, or not, and they take only the gaps they
want. Round 1 is never asked, and nothing is proposed for them. Every rule in `SKILL.md` holds.

1. **Ask,** as the first question, once you know where their setup lives: "May I look around your setup
   folder before I ask anything? Read-only: a script from the kit reads your setup and prints names only,
   never a value, and never opens secrets or data files." Options: yes (Recommended), no, or only one
   subfolder they name. On a no, stop here: `catalog/FEATURES.md` lists every practice, to compare by
   hand.
2. **Look.** On a yes, read now `.claude/skills/drill-to-adopt/phases/1-audit.md` and do all of it
   after its question, the Detect pass and `adoption/inventory.md` included; an older inventory is written again. Before the
   first file in `adoption/`, when the setup folder is in a git repository, ask the question of
   `modes/continuity.md`, step 2: whether to keep `adoption/` out of git (read that file now). A Detect
   that asks them something, or could not run, is not asked: its row says `not checked`.
3. **Write `adoption/compare.md`**, one row per section of `catalog/DETECT.md`, domains (a name that
   starts with `pack-`) left out, under one heading per module of `catalog/features.json`:

   | Practice | Same, partly or missing | Evidence | Take it? |
   |---|---|---|---|

   The mark Detect gave decides the second column: **have** is `same`, **partly** is `partly`, **not yet**
   is `missing`, and no mark is `not checked`. **a plugin provides one** is `same (a plugin provides
   one)`, and **partly (a plugin provides one)** is `partly (a plugin provides one)`. Evidence is the line
   of Detect's output that showed it: never a file's content, a value or a path outside their setup. Count
   the rows and the sections with a command, and quote both counts: they are the same number.
4. **What they have that the kit lacks**, from the inventory ("nothing like it in the kit, keep it"): a
   list under the tables, each line marked "yours, keep it".
5. **Show it.** How many are same, partly, missing and not checked; then the rows that are partly or
   missing. "missing" is not a fault, and taking nothing is a good answer. When they ask how their copy
   of a kit item differs from the kit's, run `node tools/compare-install.mjs <kit path> <installed path>`
   from the kit's folder and show what it prints.
6. **One question: which gaps.** "None (Recommended)", as the answer that changes least; "these: give the
   names or numbers"; Not sure: none. Write each answer in the last column. The scanner first, as
   continuity mode step 3 says, before the first gap is taken. Then each gap they picked goes to
   `vet-and-adopt` under its card, one at a time, and nothing else is installed. Never replace theirs: a
   row that is `same` or `partly` is offered as fold or keep, never as a second copy. No data rules were
   asked, so the strictest reading holds (`ADOPT.md`, Rules): nothing leaves the company, no remote,
   no personal account on work data, until they say otherwise.
7. **Record.** `vet-and-adopt` writes each row of `adoption/decisions.md`. After each install, run the
   item's Detect again and update its mark in `adoption/inventory.md` and in `adoption/compare.md`. Say
   that "Start the adoption" later starts after the audit, with this inventory, and keeps what they took.
