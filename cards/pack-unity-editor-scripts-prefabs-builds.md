---
id: pack-unity-editor-scripts-prefabs-builds
module: domains
checked: 2026-11-09
tokens:
  light: 48
  standard: 48
  full: 48
---

# Domain: Unity games (editor, scripts, prefabs, tests and builds)

## Why

- **The problem:** Unity hides many of its traps in places a first read of the code does not show: a script that works in one scene and breaks in another, a renamed field that wipes saved values, an asset import that overwrites a folder, and a build that fails at signing. A non-coder who builds a Unity game with Claude does not know which of these to ask about.
- **The reason:** this pack gives Claude six skills, each a written procedure: work the edit-run loop (compile, run code in the editor, read the console); write C# scripts and prefabs that avoid the usual Update-loop and reference traps; playtest in Play mode and profile frame cost and memory; build for PC, Android and iOS with signing and size checks; import and organise assets under a plan with no silent overwrite; and add multiplayer basics with a local two-client test.
- **The cost of skipping it:** Claude writes Unity code from general C# habits, and the faults show up as lost values, slow frames or a rejected build.
- **The principle:** [evidence before claims](../PRINCIPLES.md#evidence-before-claims). The skills read the console, the profiler and the build report before they say a change works.

## Detect

Read-only: presence and versions, never your project files. Unity has no single version command, so Detect looks for the editor folders the skills name:

- `ls -d "/c/Program Files/Unity/Hub/Editor"/* /Applications/Unity/Hub/Editor/* 2>/dev/null` lists the installed editor versions on Windows and macOS.
- Programs for the platform builds, printed as found or not found: `java -version 2>&1 | head -1` and `adb version 2>/dev/null | head -1` for Android, and `xcodebuild -version 2>/dev/null | head -1` on a Mac for iOS.
- The pack, at project and user level: `ls -d .claude/skills/unity-editor-scripts-prefabs-builds "${CLAUDE_CONFIG_DIR:-$HOME/.claude}"/skills/unity-editor-scripts-prefabs-builds 2>/dev/null`.
- Another skill that already covers the same jobs, from front matter only. Print each file's `name` and `description` lines and nothing below them:
  `awk 'FNR==1{n=0} /^---[[:space:]]*$/{n++; next} n==1 && /^(name|description):/{p=1; print FILENAME": "$0; next} n==1 && p && /^[[:space:]]/{print FILENAME": "$0; next} {p=0}' .claude/skills/*/SKILL.md "${CLAUDE_CONFIG_DIR:-$HOME/.claude}"/skills/*/SKILL.md 2>/dev/null | grep -iE 'unity|c#'`
- A skill of the same name from a plugin enabled here: run from the project folder, `claude plugin list --json | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{let l;try{l=JSON.parse(s)}catch{}if(!Array.isArray(l))return console.log("plugin check could not run");for(const p of l){const r=p.readFromFolder||p.installPath,f=r&&require("path").join(r,process.argv[1]);if(p.enabled&&f&&require("fs").existsSync(f))console.log(p.id,f)}})' skills/unity-editor-scripts-prefabs-builds/SKILL.md` prints the plugin's id and the path of each copy, and nothing else. `claude plugin list` reports which plugins are enabled for the current folder and the folder each one loads from, so a disabled plugin, a plugin installed for another repository and an old version left after an update do not count. When it prints `plugin check could not run` or an error such as `claude: command not found`, Detect says the plugin check could not run, and the item gets no plugin mark ([docs/facts.md](../docs/facts.md), "Claude Code: installed plugins and their skills").

The menu marks the domain **have** when the pack's folder exists; **partly** when another skill already covers Unity and the pack is absent; and **not yet** otherwise. When nothing marks it **have** and that plugin line prints a copy, the menu says **a plugin provides one** instead of **not yet**, or **partly (a plugin provides one)** instead of **partly**, so what is missing stays in view, and it does not offer the kit's copy as a second.

## Ask

1. **"Do you build games or tools in Unity?"**
   - Yes: take the pack. Recommended when `adoption/spec.md` names Unity, C# scripts, prefabs or a Unity build as part of your work.
   - No: skip it. Recommended otherwise, including when you use another engine.
   - Not sure: skip it for now; it comes back in update mode.
   - Default when skipped: not taken.
2. **"Where?"** (only on a yes)
   - This project only. Recommended when one project is the Unity game.
   - Every project, in your user folder. Recommended when you work in Unity across several.
   - Not sure: this project only.
   - Default when skipped: this project only.

## Needs

- The Unity editor, installed through Unity Hub, on the version your project uses. Every one of the six skills lists Unity as a need. The build skill adds the platform tools: a C++ toolchain for IL2CPP, the Android build support, and, for iOS, a Mac with Xcode.
- All six skills have a "Without local tools" section for claude.ai. There Claude cannot run Unity, so it works from the console text, folder listings and build logs you paste back.
- Accounts and keys only if you ship: a developer account for a store, a signing key for Android. The build skill says to keep the key and its password out of the chat and out of version control, and asks you for file and setting names only.
- SkillSpector for the scan, row 1 of your plan ([SkillSpector](skillspector.md)).

## Steps

1. **Claude:** runs `vet-and-adopt` on `catalog/packs/unity-editor-scripts-prefabs-builds/`: scans it with SkillSpector (`skillspector scan catalog/packs/unity-editor-scripts-prefabs-builds --no-llm`), triages the findings, and recommends the decision.
2. **Claude and you:** read what the pack ships. It holds six skill files and no scripts or templates (a search for `.cs`, `.py`, `.sh`, `.js` and `.ts` files finds none). The edit-run loop skill does tell Claude to run the Unity editor from the command line in batch mode, so read the commands in `skills/unity-editor-loop.md` with Claude before you adopt it.
3. **Claude:** copies the entry `SKILL.md` and the `skills/` folder to `<where>/skills/unity-editor-scripts-prefabs-builds/`. The pack has no agents and no standalone stubs. It shows the list first and saves on your yes.
4. **Claude:** records the decision, the scope and the undo in `adoption/decisions.md`.

**Or as a Claude Code plugin**, in place of step 3. The plugin is the whole domain as it is: ADOPT, never ADAPT, with no agents, about 48 tokens every session (estimate: the entry's description; names are not counted, and plugin step 3's `claude plugin details` gives Claude Code's own figure), for every project (`--scope user`), whatever you answered to "Where?". In a plugin every name starts with `unity-editor-scripts-prefabs-builds:`. If this domain is already in your skills folder as a copy, take the copy out first (its Undo): both would load, under two names. A plugin from a folder loads from that folder at every session start, so it is installed from a snapshot in your setup holding the files checked before your scan, never from the kit folder itself, where a later `git pull` would change it unscanned.

1. **Claude:** before the scan in step 1, runs `claude plugin marketplace list --json`: a `my-studio-os` whose `path` is not `<setup>/adoption/plugins` stops the route here (uninstall each `<name>@my-studio-os` that `claude plugin list --json` shows, then `claude plugin marketplace remove my-studio-os`). Then `node tools/plugin-snapshot.mjs . <setup> unity-editor-scripts-prefabs-builds`, shown to you: it checks the kit's plugin file by file against the pack (the entry with its skills), refuses any other file and any `plugin.json` key that could load more, and prints a hash.
2. **Claude:** after step 2, on your yes, runs it again with `--yes --expect <that hash>`: it writes the snapshot only if the files are still those it checked before your scan. A refusal or an error stops the route, with nothing installed.
3. **Claude:** runs `claude plugin marketplace add <setup>/adoption/plugins` if it is not there yet, `claude plugin install unity-editor-scripts-prefabs-builds@my-studio-os --scope user` on your yes, and `claude plugin details unity-editor-scripts-prefabs-builds@my-studio-os`, shown to you: 1 skill (the entry) and 0 agents, no hooks, no MCP servers, no LSP servers. Anything else stops the route.
4. **Claude:** runs `claude plugin list --json > <setup>/adoption/plugins/list.json` in the setup, adds the row to `adoption/decisions.md` and records it: `node tools/installed.mjs record <setup> pack-unity-editor-scripts-prefabs-builds ADOPT --plugin unity-editor-scripts-prefabs-builds@my-studio-os --plugin-version <its version in list.json> --scope user`; then `node tools/installed.mjs check <setup> pack-unity-editor-scripts-prefabs-builds --plugins-json <setup>/adoption/plugins/list.json`: anything but "it loads from its snapshot folder" stops the route, through the Undo. The plugin loads in a new session, or after `/reload-plugins`.

**If a first install stops after plugin step 2, before step 4's record** (an update stops through the Undo): Claude runs `claude plugin uninstall unity-editor-scripts-prefabs-builds@my-studio-os --scope user --keep-data` if it was installed, then `node tools/plugin-snapshot.mjs --remove <setup> unity-editor-scripts-prefabs-builds --yes`, and adds a row to `adoption/decisions.md` saying why.

**To update the plugin:** `git pull` in the kit folder first, then plugin step 1, steps 1 to 2 (a new scan first) and plugin step 2; then `claude plugin marketplace update my-studio-os` and plugin steps 3 (from `claude plugin details`) and 4 again.

## Check

1. The files exist at the paths you chose, including the six skill files under `skills/`.

   Without Claude, on either route, a copy or the plugin, the entry's `name:` and `description:` lines:

   ```check
   run: grep -cE '^(name: unity-editor-scripts-prefabs-builds[[:space:]]*|description: .+)$' "$(entry unity-editor-scripts-prefabs-builds/SKILL.md skills/unity-editor-scripts-prefabs-builds/SKILL.md)"
   expect: 2
   ```

2. **you:** in a new session, say "my Unity prefab keeps losing its changes, what am I doing wrong?". Expected: Claude opens the pack's entry, picks the scripts-and-prefabs skill, reads it in full, and walks you through the Overrides drop-down and Apply or Revert.
3. If Claude answers from general knowledge without opening the pack, the item is not done: the plan row stays unticked, and the folder name is the first thing to look at.
- **As a plugin:** plugin step 4's list and check, with the same answer; the rest of the Check is the same.

## Undo

- **Claude:** deletes the `unity-editor-scripts-prefabs-builds` folder from `skills/`.
- **Claude:** adds a row to `adoption/decisions.md` saying it was removed.
- **If it came in as a plugin:** `node tools/installed.mjs undo <setup> pack-unity-editor-scripts-prefabs-builds` shows what goes and prints the command; run `claude plugin uninstall unity-editor-scripts-prefabs-builds@my-studio-os --scope user --keep-data`, then `claude plugin list --json > <setup>/adoption/plugins/list.json` and `node tools/installed.mjs undo <setup> pack-unity-editor-scripts-prefabs-builds --yes --plugins-json <setup>/adoption/plugins/list.json`, then `node tools/plugin-snapshot.mjs --remove <setup> unity-editor-scripts-prefabs-builds --yes`, and add the row to `adoption/decisions.md`. When no kit plugin is left, `claude plugin marketplace remove my-studio-os`, and the snapshot folder can go.

## Watch out

- **The entry is the one cost every session:** about 48 tokens (estimate, bytes divided by 4). Its index, about 490 tokens (estimate), loads when a task reaches the pack, and each skill only when it is used.
- **Your project is session content.** Scripts, console text and build logs that Claude reads go over the network like any other session content ([docs/facts.md](../docs/facts.md), "Claude Code: plans, account, attribution and where session content goes"). Check your company's data rules before you open a project that is not yours.
- **Approval points.** The skills ask before they delete files, clear the Library folder, overwrite an unsaved scene or prefab, install a package, rename a serialized field, buy an asset, run Play mode on a scene that could write saves or call a live service, rent a server, open a router port, pay for a developer account, or upload a build. Keep that behaviour when you adapt them.
- **Studio references.** The build skill points to "the legal and marketing skills in the studio core" for store listing text and privacy policy. If you do not have skills for those, replace the line with the one you use.
- **Version drift.** The multiplayer skill says package names and menu names change between Unity versions, and tells Claude to say so when it cannot find one. Check the editor version against what the skill describes.
