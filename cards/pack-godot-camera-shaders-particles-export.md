---
id: pack-godot-camera-shaders-particles-export
module: domains
checked: 2026-11-09
tokens:
  light: 58
  standard: 58
  full: 58
---

# Domain: Godot games, camera, shaders, particles, export and audit

## Why

- **The problem:** Claude knows Godot 3 better than Godot 4 in places, so it writes code that does not run: old signal syntax, the wrong move call, untyped variables. Cameras that jitter, shaders that stutter, particles that cost too much and an export that fails on the last step are the next gaps, and a game whose progression "feels off" has no quick way to be checked.
- **The reason:** this pack gives Claude ten skills for Godot 4 and GDScript. Representative jobs: write typed GDScript and small scenes that run the first time; prove a change works with a headless run, tests, a screenshot and diagnostics; build 2D and 3D cameras (follow, shake, zoom, split screen); write shaders and GPU particle effects; animate with tweens; export to Windows, Linux, macOS, Android, iOS and Web, with signing and size cuts; and audit a project for code quality and for progression and currency balance. The rest cover controls, menus and saves, and working safely through an editor tool.
- **The cost of skipping it:** Claude writes Godot from memory, a change is called done without being run, and export problems appear on release day.
- **The principle:** [evidence before claims](../PRINCIPLES.md#evidence-before-claims). The test skill runs the project before and after a change and compares, and the other skills end in checks Claude can run.

## Detect

Read-only: presence and versions, never your project files. The program the skills use, printed as found or not found:

- `godot --version 2>/dev/null || godot4 --version 2>/dev/null`. Godot is the one requirement for nine of the ten skills.
- The pack, at project and user level: `ls -d .claude/skills/godot-camera-shaders-particles-export "${CLAUDE_CONFIG_DIR:-$HOME/.claude}"/skills/godot-camera-shaders-particles-export 2>/dev/null`.
- Another skill that already covers Godot, from front matter only. Print each file's `name` and `description` lines and nothing below them:
  `awk 'FNR==1{n=0} /^---[[:space:]]*$/{n++; next} n==1 && /^(name|description):/{p=1; print FILENAME": "$0; next} n==1 && p && /^[[:space:]]/{print FILENAME": "$0; next} {p=0}' .claude/skills/*/SKILL.md "${CLAUDE_CONFIG_DIR:-$HOME/.claude}"/skills/*/SKILL.md 2>/dev/null | grep -iE 'godot|gdscript|shader|particle|tween'`
- A skill of the same name from a plugin enabled here: run from the project folder, `claude plugin list --json | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{let l;try{l=JSON.parse(s)}catch{}if(!Array.isArray(l))return console.log("plugin check could not run");for(const p of l){const r=p.readFromFolder||p.installPath,f=r&&require("path").join(r,process.argv[1]);if(p.enabled&&f&&require("fs").existsSync(f))console.log(p.id,f)}})' skills/godot-camera-shaders-particles-export/SKILL.md` prints the plugin's id and the path of each copy, and nothing else. `claude plugin list` reports which plugins are enabled for the current folder and the folder each one loads from, so a disabled plugin, a plugin installed for another repository and an old version left after an update do not count. When it prints `plugin check could not run` or an error such as `claude: command not found`, Detect says the plugin check could not run, and the item gets no plugin mark ([docs/facts.md](../docs/facts.md), "Claude Code: installed plugins and their skills").

The menu marks the domain **have** when the pack's folder exists; **partly** when another skill already covers Godot and the pack is absent; and **not yet** otherwise. When nothing marks it **have** and that plugin line prints a copy, the menu says **a plugin provides one** instead of **not yet**, or **partly (a plugin provides one)** instead of **partly**, so what is missing stays in view, and it does not offer the kit's copy as a second.

## Ask

1. **"Do you build games in Godot?"**
   - Yes: take the pack. Recommended when `adoption/spec.md` names a Godot game, GDScript, shaders or game exports as part of your work.
   - No: skip it. Recommended otherwise.
   - Not sure: skip it for now; it comes back in update mode.
   - Default when skipped: not taken.
2. **"Where?"** (only on a yes)
   - This project only. Recommended when one project is the game.
   - Every project, in your user folder. Recommended when you make several Godot games.
   - Not sure: this project only.
   - Default when skipped: this project only.

## Needs

- Godot 4 on your computer. Export also needs the export templates for each platform, and, by platform, the Android SDK and a Java runtime, Xcode and an Apple developer account for iOS, and a Developer ID certificate for a macOS build outside a store. The editor-tool skill needs a tool that drives the Godot editor, which the pack does not ship.
- Nine skills have a "Without local tools" section for claude.ai: Claude then writes and fixes code and asks you to run commands and paste the output. The audit skill has no such section; it states that it works from its rubric alone when its optional linter and editor tool are missing.
- Signing and upload credentials (keystore, certificate, Apple or Steam login) stay in your environment or a secret store, never in the repo.
- SkillSpector for the scan, row 1 of your plan ([SkillSpector](skillspector.md)).

## Steps

1. **Claude:** runs `vet-and-adopt` on `catalog/packs/godot-camera-shaders-particles-export/`: scans it with SkillSpector (`skillspector scan catalog/packs/godot-camera-shaders-particles-export --no-llm`), triages the findings, and recommends the decision. Your own scan is the one that decides.
2. **Claude and you:** look for code files with `find catalog/packs/godot-camera-shaders-particles-export -type f \( -name '*.mjs' -o -name '*.py' -o -name '*.sh' -o -name '*.js' -o -name '*.ts' \)`. It found none in the version this card was written against. The skill folders `godot-camera-systems/`, `godot-export-builds/`, `godot-particles/`, `godot-shaders-basics/` and `godot-tweening/` hold written notes with GDScript and shader code examples; skim them together before the copy, because Claude copies those examples into your game.
3. **Claude:** copies the entry `SKILL.md` and the `skills/` folder to `<where>/skills/godot-camera-shaders-particles-export/`. The pack has no agents and no standalone stubs. It shows the list first and saves on your yes.
4. **Claude:** records the decision, the scope and the undo in `adoption/decisions.md`.

**Or as a Claude Code plugin**, in place of step 3. The plugin is the whole domain as it is: ADOPT, never ADAPT, with no agents, about 58 tokens every session (estimate: the entry's description; names are not counted, and plugin step 3's `claude plugin details` gives Claude Code's own figure), for every project (`--scope user`), whatever you answered to "Where?". In a plugin every name starts with `godot-camera-shaders-particles-export:`. If this domain is already in your skills folder as a copy, take the copy out first (its Undo): both would load, under two names. A plugin from a folder loads from that folder at every session start, so it is installed from a snapshot in your setup holding the files checked before your scan, never from the kit folder itself, where a later `git pull` would change it unscanned.

1. **Claude:** before the scan in step 1, runs `claude plugin marketplace list --json`: a `my-studio-os` whose `path` is not `<setup>/adoption/plugins` stops the route here (uninstall each `<name>@my-studio-os` that `claude plugin list --json` shows, then `claude plugin marketplace remove my-studio-os`). Then `node tools/plugin-snapshot.mjs . <setup> godot-camera-shaders-particles-export`, shown to you: it checks the kit's plugin file by file against the pack (the entry with its skills), refuses any other file and any `plugin.json` key that could load more, and prints a hash.
2. **Claude:** after step 2, on your yes, runs it again with `--yes --expect <that hash>`: it writes the snapshot only if the files are still those it checked before your scan. A refusal or an error stops the route, with nothing installed.
3. **Claude:** runs `claude plugin marketplace add <setup>/adoption/plugins` if it is not there yet, `claude plugin install godot-camera-shaders-particles-export@my-studio-os --scope user` on your yes, and `claude plugin details godot-camera-shaders-particles-export@my-studio-os`, shown to you: 1 skill (the entry) and 0 agents, no hooks, no MCP servers, no LSP servers. Anything else stops the route.
4. **Claude:** runs `claude plugin list --json > <setup>/adoption/plugins/list.json` in the setup, adds the row to `adoption/decisions.md` and records it: `node tools/installed.mjs record <setup> pack-godot-camera-shaders-particles-export ADOPT --plugin godot-camera-shaders-particles-export@my-studio-os --plugin-version <its version in list.json> --scope user`; then `node tools/installed.mjs check <setup> pack-godot-camera-shaders-particles-export --plugins-json <setup>/adoption/plugins/list.json`: anything but "it loads from its snapshot folder" stops the route, through the Undo. The plugin loads in a new session, or after `/reload-plugins`.

**If a first install stops after plugin step 2, before step 4's record** (an update stops through the Undo): Claude runs `claude plugin uninstall godot-camera-shaders-particles-export@my-studio-os --scope user --keep-data` if it was installed, then `node tools/plugin-snapshot.mjs --remove <setup> godot-camera-shaders-particles-export --yes`, and adds a row to `adoption/decisions.md` saying why.

**To update the plugin:** `git pull` in the kit folder first, then plugin step 1, steps 1 to 2 (a new scan first) and plugin step 2; then `claude plugin marketplace update my-studio-os` and plugin steps 3 (from `claude plugin details`) and 4 again.

## Check

1. The files exist at the paths you chose, including the ten skill files under `skills/`.

   Without Claude, on either route, a copy or the plugin, the entry's `name:` and `description:` lines:

   ```check
   run: grep -cE '^(name: godot-camera-shaders-particles-export[[:space:]]*|description: .+)$' "$(entry godot-camera-shaders-particles-export/SKILL.md skills/godot-camera-shaders-particles-export/SKILL.md)"
   expect: 2
   ```

2. **you:** in a new session, say "my 2D camera should follow the player and shake when I get hit". Expected: Claude opens the pack's entry, picks the camera skill, reads it in full, and builds a follow camera with a trauma-based shake instead of writing one from memory.
3. If Claude writes the camera without opening the pack, the item is not done: the plan row stays unticked, and the folder name is the first thing to look at.
- **As a plugin:** plugin step 4's list and check, with the same answer; the rest of the Check is the same.

## Undo

- **Claude:** deletes the `godot-camera-shaders-particles-export` folder from `skills/`.
- **you:** remove the zip from claude.ai's skill settings, if you added it there.
- **Claude:** adds a row to `adoption/decisions.md` saying it was removed.
- **If it came in as a plugin:** `node tools/installed.mjs undo <setup> pack-godot-camera-shaders-particles-export` shows what goes and prints the command; run `claude plugin uninstall godot-camera-shaders-particles-export@my-studio-os --scope user --keep-data`, then `claude plugin list --json > <setup>/adoption/plugins/list.json` and `node tools/installed.mjs undo <setup> pack-godot-camera-shaders-particles-export --yes --plugins-json <setup>/adoption/plugins/list.json`, then `node tools/plugin-snapshot.mjs --remove <setup> godot-camera-shaders-particles-export --yes`, and add the row to `adoption/decisions.md`. When no kit plugin is left, `claude plugin marketplace remove my-studio-os`, and the snapshot folder can go.

## Watch out

- **The entry is the one cost every session:** about 58 tokens (estimate, bytes divided by 4). Its index, about 888 tokens (estimate), loads when a Godot task comes up, and each skill only when it is used.
- **Your game is session content.** Scripts, scenes and screenshots that Claude reads go over the network like any other session content ([docs/facts.md](../docs/facts.md), "Claude Code: plans, account, attribution and where session content goes"). Check your rules before you open a project that holds a client's unreleased game.
- **Uploads and publishing need your approval.** The export skill says to ask before any upload or publish (Steam, itch.io, a store, a CDN or a release page), to read signing credentials from the environment, and never to write a keystore, certificate or password into a script. Keep that rule. The editor-tool skill asks first before it deletes files or changes settings that affect every scene.
- **Studio-specific wording.** The export skill's CI note says exports run locally in the studio because it has no build-minutes budget, the test skill points to the studio's own `tdd` skill, and the audit skill measures scripts against "the studio's typing rules" and calls its economy rubric "the studio's own work". Replace those with your own, and check the version numbers it gives for the Android SDK and Java against the Godot release you use.
