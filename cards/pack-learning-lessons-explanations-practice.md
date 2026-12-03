---
id: pack-learning-lessons-explanations-practice
module: domains
checked: 2026-11-09
tokens:
  light: 30
  standard: 30
  full: 30
---

# Domain: learning something from zero

## Why

- **The problem:** asking Claude to explain a topic gives you one good answer that you forget by next week. Being able to answer today feels like knowing, but it is not the same as still knowing next month.
- **The reason:** this pack holds one skill, `teach`, that asks Claude to run a small course over many sessions. The folder you work in becomes the course: a mission file (why you want this), a glossary, a list of trusted sources, short learning records of what you now know, one short HTML lesson per narrow topic that ends in one concrete win, and reference sheets. It asks Claude to teach from sources it has found, not from memory, and to build in retrieval practice, spaced returns to old material and mixed practice.
- **The cost of skipping it:** every session starts from nothing, the explanations come from memory, and nothing makes you recall what you learned.
- **The principle:** [evidence before claims](../PRINCIPLES.md#evidence-before-claims). The skill must find sources before it writes a lesson, and each lesson cites its best source.

## Detect

Read-only: presence only, never your notes. `"${CLAUDE_CONFIG_DIR:-$HOME/.claude}"` is your user folder: `~/.claude`, unless `CLAUDE_CONFIG_DIR` moves it.

- The pack and the stub, at project and user level: `ls -d .claude/skills/learning-lessons-explanations-practice .claude/skills/teach "${CLAUDE_CONFIG_DIR:-$HOME/.claude}"/skills/learning-lessons-explanations-practice "${CLAUDE_CONFIG_DIR:-$HOME/.claude}"/skills/teach 2>/dev/null`. This pack has no agents.
- Whether a course folder already exists here (names only): `ls MISSION.md GLOSSARY.md RESOURCES.md lessons learning-records 2>/dev/null`.
- Another skill that already teaches, from its front matter only:
  `for f in .claude/skills/*/SKILL.md "${CLAUDE_CONFIG_DIR:-$HOME/.claude}"/skills/*/SKILL.md; do [ -f "$f" ] && sed -n '2,/^---$/p' "$f" | grep -qiE 'teach|tutor|lesson|learn|course|flashcard' && echo "$f"; done`
- A skill of the same name from a plugin enabled here: run from the project folder, `claude plugin list --json | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{let l;try{l=JSON.parse(s)}catch{}if(!Array.isArray(l))return console.log("plugin check could not run");for(const p of l){const r=p.readFromFolder||p.installPath,f=r&&require("path").join(r,process.argv[1]);if(p.enabled&&f&&require("fs").existsSync(f))console.log(p.id,f)}})' skills/learning-lessons-explanations-practice/SKILL.md` prints the plugin's id and the path of each copy, and nothing else. `claude plugin list` reports which plugins are enabled for the current folder and the folder each one loads from, so a disabled plugin, a plugin installed for another repository and an old version left after an update do not count. When it prints `plugin check could not run` or an error such as `claude: command not found`, Detect says the plugin check could not run, and the item gets no plugin mark ([docs/facts.md](../docs/facts.md), "Claude Code: installed plugins and their skills").

The menu marks the domain **have** when the pack's folder exists; **partly** when another skill already teaches and the pack is absent; and **not yet** otherwise. When nothing marks it **have** and that plugin line prints a copy, the menu says **a plugin provides one** instead of **not yet**, or **partly (a plugin provides one)** instead of **partly**, so what is missing stays in view, and it does not offer the kit's copy as a second.

## Ask

1. **"Do you want to learn new subjects with Claude, over several sessions?"**
   - Yes: take the pack. Recommended when `adoption/spec.md` names studying, a course, an exam, a new language or a new tool you must learn.
   - No: skip it. Recommended otherwise.
   - Not sure: skip it for now; it comes back in update mode.
   - Default when skipped: not taken.
2. **"Where?"** (only on a yes)
   - This project only. Recommended when you will learn one subject in one folder. The course files are written into the folder you work in, so a dedicated folder per subject keeps them tidy.
   - Every project, in your user folder. Recommended when you want to start a course from any folder.
   - Not sure: this project only.
   - Default when skipped: this project only.
3. **"Take the `teach` command stub?"** (only on a yes)
   - Yes: a one-line skill `teach`, marked user only in the pack, which sends Claude into the pack. You start it by name: Claude cannot start it itself, so its description never loads and it costs 0 tokens every session. Recommended, because it is how you start a course on purpose.
   - No: the entry still reaches the skill when you ask to learn something.
   - Not sure: yes.
   - Default when skipped: yes.

The pack has no agents.

## Needs

- No program is required. The skill can open a finished lesson in your browser with a command, and it searches the web for sources when your session allows it. The pack has no "Without local tools" section; on claude.ai the lessons are files Claude can show you, but a multi-session course needs a folder that persists, which Claude Code gives you and claude.ai does not.
- SkillSpector for the scan, row 1 of your plan ([SkillSpector](skillspector.md)).

## Steps

1. **Claude:** runs `vet-and-adopt` on `catalog/packs/learning-lessons-explanations-practice/`: scans it with SkillSpector (`skillspector scan catalog/packs/learning-lessons-explanations-practice --no-llm`), triages the findings, and recommends the decision. Your own scan is the one that decides.
2. **Claude:** reads the pack with you. It ships no script files (no `.mjs`, `.py` or `.sh`); it has the skill and four format notes for the course files.
3. **Claude:** copies the entry `SKILL.md` and the `skills/` folder to `<where>/skills/learning-lessons-explanations-practice/`, and, on a yes to question 3, `catalog/packs/learning-lessons-explanations-practice/stubs/teach/SKILL.md` to `<where>/skills/teach/SKILL.md`. It shows the list first and saves on your yes.
4. **Claude:** records the decision, the scope and the undo in `adoption/decisions.md`.

**Or as a Claude Code plugin**, in place of step 3. The plugin is the whole domain as it is: ADOPT, never ADAPT, with no agents, about 30 tokens every session (estimate: the entry's description; a stub you start by name adds none, as its description stays out of context, though `plugin details` counts it; names are not counted, and plugin step 3's `claude plugin details` gives Claude Code's own figure), for every project (`--scope user`), whatever you answered to "Where?". In a plugin every name starts with `learning-lessons-explanations-practice:`, so you type `/learning-lessons-explanations-practice:teach`. If this domain is already in your skills folder as a copy, take the copy out first (its Undo): both would load, under two names. A plugin from a folder loads from that folder at every session start, so it is installed from a snapshot in your setup holding the files checked before your scan, never from the kit folder itself, where a later `git pull` would change it unscanned.

1. **Claude:** before the scan in step 1, runs `claude plugin marketplace list --json`: a `my-studio-os` whose `path` is not `<setup>/adoption/plugins` stops the route here (uninstall each `<name>@my-studio-os` that `claude plugin list --json` shows, then `claude plugin marketplace remove my-studio-os`). Then `node tools/plugin-snapshot.mjs . <setup> learning-lessons-explanations-practice`, shown to you: it checks the kit's plugin file by file against the pack (the entry with its skills, 1 stub), refuses any other file and any `plugin.json` key that could load more, and prints a hash.
2. **Claude:** after step 2, on your yes, runs it again with `--yes --expect <that hash>`: it writes the snapshot only if the files are still those it checked before your scan. A refusal or an error stops the route, with nothing installed.
3. **Claude:** runs `claude plugin marketplace add <setup>/adoption/plugins` if it is not there yet, `claude plugin install learning-lessons-explanations-practice@my-studio-os --scope user` on your yes, and `claude plugin details learning-lessons-explanations-practice@my-studio-os`, shown to you: 2 skills (the entry and its stub) and 0 agents, no hooks, no MCP servers, no LSP servers. Anything else stops the route.
4. **Claude:** runs `claude plugin list --json > <setup>/adoption/plugins/list.json` in the setup, adds the row to `adoption/decisions.md` and records it: `node tools/installed.mjs record <setup> pack-learning-lessons-explanations-practice ADOPT --plugin learning-lessons-explanations-practice@my-studio-os --plugin-version <its version in list.json> --scope user`; then `node tools/installed.mjs check <setup> pack-learning-lessons-explanations-practice --plugins-json <setup>/adoption/plugins/list.json`: anything but "it loads from its snapshot folder" stops the route, through the Undo. The plugin loads in a new session, or after `/reload-plugins`.

**If a first install stops after plugin step 2, before step 4's record** (an update stops through the Undo): Claude runs `claude plugin uninstall learning-lessons-explanations-practice@my-studio-os --scope user --keep-data` if it was installed, then `node tools/plugin-snapshot.mjs --remove <setup> learning-lessons-explanations-practice --yes`, and adds a row to `adoption/decisions.md` saying why.

**To update the plugin:** `git pull` in the kit folder first, then plugin step 1, steps 1 to 2 (a new scan first) and plugin step 2; then `claude plugin marketplace update my-studio-os` and plugin steps 3 (from `claude plugin details`) and 4 again.

## Check

1. The files exist at the paths you chose.

   Without Claude, on either route, a copy or the plugin, the entry's `name:` and `description:` lines:

   ```check
   run: grep -cE '^(name: learning-lessons-explanations-practice[[:space:]]*|description: .+)$' "$(entry learning-lessons-explanations-practice/SKILL.md skills/learning-lessons-explanations-practice/SKILL.md)"
   expect: 2
   ```

2. **you:** in a new, empty folder, say "I want to learn <a subject> from zero". Expected: Claude reads the entry, opens the `teach` skill, asks why you want it (the mission) before it writes a lesson, and says it will look for trusted sources first.
3. If Claude explains the whole subject in one reply without asking for your mission or creating course files, the item is not done: the plan row stays unticked, and the folder name is the first thing to look at.
- **As a plugin:** plugin step 4's list and check, with the same answer; the rest of the Check is the same.

## Undo

- **Claude:** deletes `learning-lessons-explanations-practice` and, if copied, `teach` from `skills/`.
- **you:** the course files a session wrote into a folder (mission, lessons, records) are yours; delete or keep them.
- **Claude:** adds a row to `adoption/decisions.md` saying it was removed.
- **If it came in as a plugin:** `node tools/installed.mjs undo <setup> pack-learning-lessons-explanations-practice` shows what goes and prints the command; run `claude plugin uninstall learning-lessons-explanations-practice@my-studio-os --scope user --keep-data`, then `claude plugin list --json > <setup>/adoption/plugins/list.json` and `node tools/installed.mjs undo <setup> pack-learning-lessons-explanations-practice --yes --plugins-json <setup>/adoption/plugins/list.json`, then `node tools/plugin-snapshot.mjs --remove <setup> learning-lessons-explanations-practice --yes`, and add the row to `adoption/decisions.md`. When no kit plugin is left, `claude plugin marketplace remove my-studio-os`, and the snapshot folder can go.

## Watch out

- **The entry is the one cost every session:** about 30 tokens (estimate, bytes divided by 4). Its index, about 131 tokens (estimate), loads when a task reaches the pack, and the `teach` skill only when it is used.
- **It writes many files into your folder.** A course adds a mission file, a glossary, a source list, lessons and records. Start it in a folder meant for that subject, not inside a project you ship.
- **Sources decide the quality.** The skill is told not to teach from memory; check the source list it builds before you trust the lessons, and expect it to go to the web.
- **What you tell it is session content.** Your goals and answers go over the network like any other session content ([docs/facts.md](../docs/facts.md), "Claude Code: plans, account, attribution and where session content goes").
- **Studio wording.** The skill's front matter names the studio as author and calls itself part of "this workspace"; adapt that line to your setup in step 2.
