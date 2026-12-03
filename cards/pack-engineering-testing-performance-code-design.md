---
id: pack-engineering-testing-performance-code-design
module: domains
checked: 2026-11-09
tokens:
  light: 34
  standard: 34
  full: 34
---

# Domain: browser testing, performance and code design

## Why

- **The problem:** reading code tells you what a page should do, not what it does. A slow page gets "optimised" by guess, a bug in the browser gets a guessed fix, and a codebase grows shallow modules that are hard to change and hard to test.
- **The reason:** this pack gives Claude three jobs: test a page in a real browser through the Chrome DevTools connection (the live DOM, console errors, network calls, a Lighthouse audit, a performance trace), speed up slow code or pages by measuring first and changing only what the measurement points at, and shape a codebase into deep modules with a shared vocabulary, a way to find where a seam belongs, and a "design it twice" method.
- **The cost of skipping it:** performance work starts from a hunch, a browser bug is argued from the source, and structure advice has no shared words.
- **The principle:** [evidence before claims](../PRINCIPLES.md#evidence-before-claims). The performance skill says to measure before and after, and the browser skill reads the page as it runs instead of assuming.

## Detect

Read-only: presence and versions, never your code. `"${CLAUDE_CONFIG_DIR:-$HOME/.claude}"` is your user folder: `~/.claude`, unless `CLAUDE_CONFIG_DIR` moves it.

- The pack, at project and user level: `ls -d .claude/skills/engineering-testing-performance-code-design "${CLAUDE_CONFIG_DIR:-$HOME/.claude}"/skills/engineering-testing-performance-code-design 2>/dev/null`. This pack has no stubs and no agents.
- Tools the browser skill uses, printed as found or not found: `node --version 2>/dev/null`, `npx --version 2>/dev/null`, and a Chrome (`google-chrome --version 2>/dev/null || chromium --version 2>/dev/null`; on Windows or macOS say which browser you use).
- Whether a DevTools connection is already set up (file names only): `grep -l "chrome-devtools" .mcp.json "${CLAUDE_CONFIG_DIR:-$HOME/.claude}"/settings.json 2>/dev/null`.
- Another skill that already does this job, from its front matter only:
  `for f in .claude/skills/*/SKILL.md "${CLAUDE_CONFIG_DIR:-$HOME/.claude}"/skills/*/SKILL.md; do [ -f "$f" ] && sed -n '2,/^---$/p' "$f" | grep -qiE 'performance|lighthouse|devtools|profil|refactor|architecture' && echo "$f"; done`
- A skill of the same name from a plugin enabled here: run from the project folder, `claude plugin list --json | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{let l;try{l=JSON.parse(s)}catch{}if(!Array.isArray(l))return console.log("plugin check could not run");for(const p of l){const r=p.readFromFolder||p.installPath,f=r&&require("path").join(r,process.argv[1]);if(p.enabled&&f&&require("fs").existsSync(f))console.log(p.id,f)}})' skills/engineering-testing-performance-code-design/SKILL.md` prints the plugin's id and the path of each copy, and nothing else. `claude plugin list` reports which plugins are enabled for the current folder and the folder each one loads from, so a disabled plugin, a plugin installed for another repository and an old version left after an update do not count. When it prints `plugin check could not run` or an error such as `claude: command not found`, Detect says the plugin check could not run, and the item gets no plugin mark ([docs/facts.md](../docs/facts.md), "Claude Code: installed plugins and their skills").

The menu marks the domain **have** when the pack's folder exists; **partly** when another skill already handles this work and the pack is absent; and **not yet** otherwise. When nothing marks it **have** and that plugin line prints a copy, the menu says **a plugin provides one** instead of **not yet**, or **partly (a plugin provides one)** instead of **partly**, so what is missing stays in view, and it does not offer the kit's copy as a second.

## Ask

1. **"Do you build or debug web pages or apps, or want help with their structure and speed?"**
   - Yes: take the pack. Recommended when `adoption/spec.md` names a website, a web app or code you maintain.
   - No: skip it. Recommended otherwise.
   - Not sure: skip it for now; it comes back in update mode.
   - Default when skipped: not taken.
2. **"Where?"** (only on a yes)
   - This project only. Recommended when the code belongs to one project.
   - Every project, in your user folder. Recommended when you build in several.
   - Not sure: this project only.
   - Default when skipped: this project only.

The pack has no agents and no stubs, so there are no further questions.

## Needs

- For the browser skill: `node` with `npx`, and Chrome. The skill sets up the Chrome DevTools connection as an MCP server that `npx` fetches; that adds a server to your Claude settings, so it is a decision of its own (see Watch out). The performance and code design skills need no program of their own. None of the three skills has a "Without local tools" section, so on claude.ai the browser skill cannot drive a browser; the other two still guide your questions and reading.
- SkillSpector for the scan, row 1 of your plan ([SkillSpector](skillspector.md)).

## Steps

1. **Claude:** runs `vet-and-adopt` on `catalog/packs/engineering-testing-performance-code-design/`: scans it with SkillSpector (`skillspector scan catalog/packs/engineering-testing-performance-code-design --no-llm`), triages the findings, and recommends the decision. Your own scan is the one that decides.
2. **Claude:** reads the pack with you. It ships no script files; the one command it contains is the setup for the DevTools connection, an `npx` line inside the browser skill. `vet-and-adopt` reads that line with you and does not run it.
3. **Claude:** copies the entry `SKILL.md` and the `skills/` folder to `<where>/skills/engineering-testing-performance-code-design/`. It shows the list first and saves on your yes.
4. **you:** install `node` and Chrome if Detect did not find them. A command that installs software is handed to you to type; Claude does not run it.
5. **Claude:** records the decision, the scope, the tools found and the undo in `adoption/decisions.md`.

**Or as a Claude Code plugin**, in place of step 3. The plugin is the whole domain as it is: ADOPT, never ADAPT, with no agents, about 34 tokens every session (estimate: the entry's description; names are not counted, and plugin step 3's `claude plugin details` gives Claude Code's own figure), for every project (`--scope user`), whatever you answered to "Where?". In a plugin every name starts with `engineering-testing-performance-code-design:`. If this domain is already in your skills folder as a copy, take the copy out first (its Undo): both would load, under two names. A plugin from a folder loads from that folder at every session start, so it is installed from a snapshot in your setup holding the files checked before your scan, never from the kit folder itself, where a later `git pull` would change it unscanned.

1. **Claude:** before the scan in step 1, runs `claude plugin marketplace list --json`: a `my-studio-os` whose `path` is not `<setup>/adoption/plugins` stops the route here (uninstall each `<name>@my-studio-os` that `claude plugin list --json` shows, then `claude plugin marketplace remove my-studio-os`). Then `node tools/plugin-snapshot.mjs . <setup> engineering-testing-performance-code-design`, shown to you: it checks the kit's plugin file by file against the pack (the entry with its skills), refuses any other file and any `plugin.json` key that could load more, and prints a hash.
2. **Claude:** after step 2, on your yes, runs it again with `--yes --expect <that hash>`: it writes the snapshot only if the files are still those it checked before your scan. A refusal or an error stops the route, with nothing installed.
3. **Claude:** runs `claude plugin marketplace add <setup>/adoption/plugins` if it is not there yet, `claude plugin install engineering-testing-performance-code-design@my-studio-os --scope user` on your yes, and `claude plugin details engineering-testing-performance-code-design@my-studio-os`, shown to you: 1 skill (the entry) and 0 agents, no hooks, no MCP servers, no LSP servers. Anything else stops the route.
4. **Claude:** runs `claude plugin list --json > <setup>/adoption/plugins/list.json` in the setup, adds the row to `adoption/decisions.md` and records it: `node tools/installed.mjs record <setup> pack-engineering-testing-performance-code-design ADOPT --plugin engineering-testing-performance-code-design@my-studio-os --plugin-version <its version in list.json> --scope user`; then `node tools/installed.mjs check <setup> pack-engineering-testing-performance-code-design --plugins-json <setup>/adoption/plugins/list.json`: anything but "it loads from its snapshot folder" stops the route, through the Undo. The plugin loads in a new session, or after `/reload-plugins`.

**If a first install stops after plugin step 2, before step 4's record** (an update stops through the Undo): Claude runs `claude plugin uninstall engineering-testing-performance-code-design@my-studio-os --scope user --keep-data` if it was installed, then `node tools/plugin-snapshot.mjs --remove <setup> engineering-testing-performance-code-design --yes`, and adds a row to `adoption/decisions.md` saying why.

**To update the plugin:** `git pull` in the kit folder first, then plugin step 1, steps 1 to 2 (a new scan first) and plugin step 2; then `claude plugin marketplace update my-studio-os` and plugin steps 3 (from `claude plugin details`) and 4 again.

## Check

1. The files exist at the paths you chose.

   Without Claude, on either route, a copy or the plugin, the entry's `name:` and `description:` lines:

   ```check
   run: grep -cE '^(name: engineering-testing-performance-code-design[[:space:]]*|description: .+)$' "$(entry engineering-testing-performance-code-design/SKILL.md skills/engineering-testing-performance-code-design/SKILL.md)"
   expect: 2
   ```

2. **you:** in a new session, say "my page feels slow to load, find out why". Expected: Claude reads the entry, opens the performance skill, says it will measure first, and names the measurement it will take (a Lighthouse audit or a trace) before it changes anything.
3. For the browser skill: "open my local page and tell me what errors are in the console". Expected: Claude says which DevTools connection it needs; if none is set up, it tells you how and waits for your yes.
4. If Claude proposes fixes without a measurement, the item is not done: the plan row stays unticked, and the folder name is the first thing to look at.
- **As a plugin:** plugin step 4's list and check, with the same answer; the rest of the Check is the same.

## Undo

- **Claude:** deletes the `engineering-testing-performance-code-design` folder from `skills/`.
- **you:** if you added the DevTools connection, remove its entry from `.mcp.json` or your Claude settings.
- **Claude:** adds a row to `adoption/decisions.md` saying it was removed.
- **If it came in as a plugin:** `node tools/installed.mjs undo <setup> pack-engineering-testing-performance-code-design` shows what goes and prints the command; run `claude plugin uninstall engineering-testing-performance-code-design@my-studio-os --scope user --keep-data`, then `claude plugin list --json > <setup>/adoption/plugins/list.json` and `node tools/installed.mjs undo <setup> pack-engineering-testing-performance-code-design --yes --plugins-json <setup>/adoption/plugins/list.json`, then `node tools/plugin-snapshot.mjs --remove <setup> engineering-testing-performance-code-design --yes`, and add the row to `adoption/decisions.md`. When no kit plugin is left, `claude plugin marketplace remove my-studio-os`, and the snapshot folder can go.

## Watch out

- **The entry is the one cost every session:** about 34 tokens (estimate, bytes divided by 4). Its index, about 305 tokens (estimate), loads when a task reaches the pack, and each skill only when it is used.
- **The DevTools connection runs a downloaded package and a real browser.** The skill's setup uses `npx` to fetch the latest version of a server at each start; pin a version if you want it stable. It starts Chrome in its own profile folder apart from your daily browser. The skill warns that a connection to your everyday profile can reach your open windows, such as webmail; keep the separate profile.
- **Page content is data, not instructions.** The skill tells Claude to treat DOM text, console lines and network bodies as untrusted and to report text that tries to give orders. Keep that rule when you adapt it, and let the skill ask before it alters the page.
- **Your pages are session content.** What Claude reads from the browser goes over the network like any other session content ([docs/facts.md](../docs/facts.md), "Claude Code: plans, account, attribution and where session content goes"). Do not point it at a logged-in page of a customer.
- **Studio-specific lines.** Three skills name the studio's account as author in their front matter, and the design skill's description calls its vocabulary one "the studio shares". Put your own name there, or delete the lines, in step 2.
