---
id: pack-android-swiftui-react-native-app-building
module: domains
checked: 2026-11-09
tokens:
  light: 57
  standard: 57
  full: 57
---

# Domain: phone apps (Android, SwiftUI and React Native)

## Why

- **The problem:** a phone app that runs on your device can still be refused at the store. Play and the App Store change their rules often, a remembered deadline is out of date, and a non-coder who builds an app with Claude learns of the rejection from an email, not from the code.
- **The reason:** this pack gives Claude three skills, each a written procedure: build and update a native Android app with Compose, with R8 shrinking, edge-to-edge layout and the Play policy changes that block releases; review SwiftUI and iPhone code for the usual faults, App Store rules and accessibility before it ships; and set up, build, update and test a React Native app with Expo.
- **The cost of skipping it:** Claude answers store-policy questions from memory, which is where numbers and deadlines go stale, and a rejection costs you a release cycle.
- **The principle:** [evidence before claims](../PRINCIPLES.md#evidence-before-claims). The Android skill says never to trust a remembered policy number and to work from the current Play Console page, and each skill ends in a checklist you can verify.

## Detect

Read-only: presence and versions, never your app's code. Programs the skills use, printed as found or not found:

- `node --version` and `npm --version` for React Native and Expo; `java -version 2>&1 | head -1` and `adb version 2>/dev/null | head -1` for Android; `xcodebuild -version 2>/dev/null | head -1` on a Mac for SwiftUI.
- The pack, at project and user level: `ls -d .claude/skills/android-swiftui-react-native-app-building "${CLAUDE_CONFIG_DIR:-$HOME/.claude}"/skills/android-swiftui-react-native-app-building 2>/dev/null`.
- Another skill that already covers the same jobs, from front matter only. Print each file's `name` and `description` lines and nothing below them:
  `awk 'FNR==1{n=0} /^---[[:space:]]*$/{n++; next} n==1 && /^(name|description):/{p=1; print FILENAME": "$0; next} n==1 && p && /^[[:space:]]/{print FILENAME": "$0; next} {p=0}' .claude/skills/*/SKILL.md "${CLAUDE_CONFIG_DIR:-$HOME/.claude}"/skills/*/SKILL.md 2>/dev/null | grep -iE 'android|swiftui|ios|react native|expo|play store|app store'`
- A skill of the same name from a plugin enabled here: run from the project folder, `claude plugin list --json | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{let l;try{l=JSON.parse(s)}catch{}if(!Array.isArray(l))return console.log("plugin check could not run");for(const p of l){const r=p.readFromFolder||p.installPath,f=r&&require("path").join(r,process.argv[1]);if(p.enabled&&f&&require("fs").existsSync(f))console.log(p.id,f)}})' skills/android-swiftui-react-native-app-building/SKILL.md` prints the plugin's id and the path of each copy, and nothing else. `claude plugin list` reports which plugins are enabled for the current folder and the folder each one loads from, so a disabled plugin, a plugin installed for another repository and an old version left after an update do not count. When it prints `plugin check could not run` or an error such as `claude: command not found`, Detect says the plugin check could not run, and the item gets no plugin mark ([docs/facts.md](../docs/facts.md), "Claude Code: installed plugins and their skills").

The menu marks the domain **have** when the pack's folder exists; **partly** when another skill already covers phone-app building and the pack is absent; and **not yet** otherwise. When nothing marks it **have** and that plugin line prints a copy, the menu says **a plugin provides one** instead of **not yet**, or **partly (a plugin provides one)** instead of **partly**, so what is missing stays in view, and it does not offer the kit's copy as a second.

## Ask

1. **"Do you build or publish phone apps for Android, iPhone or both?"**
   - Yes: take the pack. Recommended when `adoption/spec.md` names an Android app, an iPhone app, React Native, Expo or a store release as part of your work.
   - No: skip it. Recommended otherwise.
   - Not sure: skip it for now; it comes back in update mode.
   - Default when skipped: not taken.
2. **"Where?"** (only on a yes)
   - This project only. Recommended when one project is the app.
   - Every project, in your user folder. Recommended when you build apps in several.
   - Not sure: this project only.
   - Default when skipped: this project only.

## Needs

- Per skill: Android Studio for the Android skill, Xcode on a Mac for the SwiftUI skill, Node for the React Native skill. A skill you do not use needs none of them.
- All three skills have a "Without local tools" section for claude.ai. There Claude works from the files, manifest, warnings and rejection text you paste, and says plainly that it ran nothing.
- Accounts and keys only if you ship: a Play Console account, an Apple developer account, an Expo account for cloud builds. The skills say never to print or commit a signing key or its passwords.
- SkillSpector for the scan, row 1 of your plan ([SkillSpector](skillspector.md)).

## Steps

1. **Claude:** runs `vet-and-adopt` on `catalog/packs/android-swiftui-react-native-app-building/`: scans it with SkillSpector (`skillspector scan catalog/packs/android-swiftui-react-native-app-building --no-llm`), triages the findings, and recommends the decision.
2. **Claude and you:** read what the pack ships. It holds three skill files and no scripts or templates (a search for `.py`, `.sh`, `.js`, `.ts` and `.mjs` files finds none). The React Native skill does name commands that install and run software (`npm install -g eas-cli`, `eas login`, `eas build`, `eas update`); read them in `skills/react-native-and-expo-basics.md` with Claude.
3. **Claude:** copies the entry `SKILL.md` and the `skills/` folder to `<where>/skills/android-swiftui-react-native-app-building/`. The pack has no agents and no standalone stubs. It shows the list first and saves on your yes.
4. **Claude:** records the decision, the scope and the undo in `adoption/decisions.md`.

**Or as a Claude Code plugin**, in place of step 3. The plugin is the whole domain as it is: ADOPT, never ADAPT, with no agents, about 57 tokens every session (estimate: the entry's description; names are not counted, and plugin step 3's `claude plugin details` gives Claude Code's own figure), for every project (`--scope user`), whatever you answered to "Where?". In a plugin every name starts with `android-swiftui-react-native-app-building:`. If this domain is already in your skills folder as a copy, take the copy out first (its Undo): both would load, under two names. A plugin from a folder loads from that folder at every session start, so it is installed from a snapshot in your setup holding the files checked before your scan, never from the kit folder itself, where a later `git pull` would change it unscanned.

1. **Claude:** before the scan in step 1, runs `claude plugin marketplace list --json`: a `my-studio-os` whose `path` is not `<setup>/adoption/plugins` stops the route here (uninstall each `<name>@my-studio-os` that `claude plugin list --json` shows, then `claude plugin marketplace remove my-studio-os`). Then `node tools/plugin-snapshot.mjs . <setup> android-swiftui-react-native-app-building`, shown to you: it checks the kit's plugin file by file against the pack (the entry with its skills), refuses any other file and any `plugin.json` key that could load more, and prints a hash.
2. **Claude:** after step 2, on your yes, runs it again with `--yes --expect <that hash>`: it writes the snapshot only if the files are still those it checked before your scan. A refusal or an error stops the route, with nothing installed.
3. **Claude:** runs `claude plugin marketplace add <setup>/adoption/plugins` if it is not there yet, `claude plugin install android-swiftui-react-native-app-building@my-studio-os --scope user` on your yes, and `claude plugin details android-swiftui-react-native-app-building@my-studio-os`, shown to you: 1 skill (the entry) and 0 agents, no hooks, no MCP servers, no LSP servers. Anything else stops the route.
4. **Claude:** runs `claude plugin list --json > <setup>/adoption/plugins/list.json` in the setup, adds the row to `adoption/decisions.md` and records it: `node tools/installed.mjs record <setup> pack-android-swiftui-react-native-app-building ADOPT --plugin android-swiftui-react-native-app-building@my-studio-os --plugin-version <its version in list.json> --scope user`; then `node tools/installed.mjs check <setup> pack-android-swiftui-react-native-app-building --plugins-json <setup>/adoption/plugins/list.json`: anything but "it loads from its snapshot folder" stops the route, through the Undo. The plugin loads in a new session, or after `/reload-plugins`.

**If a first install stops after plugin step 2, before step 4's record** (an update stops through the Undo): Claude runs `claude plugin uninstall android-swiftui-react-native-app-building@my-studio-os --scope user --keep-data` if it was installed, then `node tools/plugin-snapshot.mjs --remove <setup> android-swiftui-react-native-app-building --yes`, and adds a row to `adoption/decisions.md` saying why.

**To update the plugin:** `git pull` in the kit folder first, then plugin step 1, steps 1 to 2 (a new scan first) and plugin step 2; then `claude plugin marketplace update my-studio-os` and plugin steps 3 (from `claude plugin details`) and 4 again.

## Check

1. The files exist at the paths you chose, including the three skill files under `skills/`.

   Without Claude, on either route, a copy or the plugin, the entry's `name:` and `description:` lines:

   ```check
   run: grep -cE '^(name: android-swiftui-react-native-app-building[[:space:]]*|description: .+)$' "$(entry android-swiftui-react-native-app-building/SKILL.md skills/android-swiftui-react-native-app-building/SKILL.md)"
   expect: 2
   ```

2. **you:** in a new session, say "Google Play rejected my Android update, here is the email". Expected: Claude opens the pack's entry, picks the Android skill, reads it in full, and asks for the merged manifest and the current Play policy text instead of answering from memory.
3. If Claude explains the rejection without opening the pack, the item is not done: the plan row stays unticked, and the folder name is the first thing to look at.
- **As a plugin:** plugin step 4's list and check, with the same answer; the rest of the Check is the same.

## Undo

- **Claude:** deletes the `android-swiftui-react-native-app-building` folder from `skills/`.
- **Claude:** adds a row to `adoption/decisions.md` saying it was removed.
- **If it came in as a plugin:** `node tools/installed.mjs undo <setup> pack-android-swiftui-react-native-app-building` shows what goes and prints the command; run `claude plugin uninstall android-swiftui-react-native-app-building@my-studio-os --scope user --keep-data`, then `claude plugin list --json > <setup>/adoption/plugins/list.json` and `node tools/installed.mjs undo <setup> pack-android-swiftui-react-native-app-building --yes --plugins-json <setup>/adoption/plugins/list.json`, then `node tools/plugin-snapshot.mjs --remove <setup> android-swiftui-react-native-app-building --yes`, and add the row to `adoption/decisions.md`. When no kit plugin is left, `claude plugin marketplace remove my-studio-os`, and the snapshot folder can go.

## Watch out

- **The entry is the one cost every session:** about 57 tokens (estimate, bytes divided by 4). Its index, about 322 tokens (estimate), loads when a task reaches the pack, and each skill only when it is used.
- **Your app code is session content.** Files, manifests and rejection emails that Claude reads go over the network like any other session content ([docs/facts.md](../docs/facts.md), "Claude Code: plans, account, attribution and where session content goes"). Check your company's data rules before you open an app that is not yours.
- **Upload, review and payment need your approval.** The skills do not upload a build, press "send for review", change a store listing, pay a fee, start a cloud build that may be billed, or send an over-the-air update to real users without your yes. Keep that behaviour when you adapt them.
- **Policy changes.** Store rules and deadlines move. Check what Claude cites against the store's own page that day.
- **Studio references.** The Android skill hands privacy-policy and legal wording to a studio skill named `legal-play-gate`. If you have no skill by that name, replace the line with the one you use, or take the legal check from a lawyer.
