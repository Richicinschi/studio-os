---
id: pack-advisor-council-for-big-decisions
module: domains
checked: 2026-11-09
tokens:
  light: 49
  standard: 49
  full: 560
other_figures:
  - 190
---

# Domain: a council of viewpoints for big decisions

## Why

- **The problem:** one model gives one view, shaped by how you framed the question, and asking the same thread for a second opinion gets the same view again. A big decision, such as a tool choice, a design or what to ship first, deserves someone whose whole job is to find what is wrong with it.
- **The reason:** this pack holds a `council` skill and eight seats, one lens each: founder, skeptic, designer, architect, counsel, treasurer, user advocate and operator. The council skill asks Claude to pick the seats that suit the question, run them on the same context, and return one brief: a line per seat, where they disagree, a recommendation, and the decision handed back to you.
- **The cost of skipping it:** a big decision gets one view, and nothing in that view argues back.
- **The principle:** [push back once, then do it](../PRINCIPLES.md#push-back-once-then-do-it). Each seat states its concern once, from its own lens; the brief shows the conflict instead of averaging it away, and the decision stays yours.

## Detect

Read-only: names, descriptions and counts, never a skill's or an agent's instructions, and no network. `"${CLAUDE_CONFIG_DIR:-$HOME/.claude}"` is your user folder: `~/.claude`, unless `CLAUDE_CONFIG_DIR` moves it.

- The pack, the council skill and the seats, at project and user level: `ls -d .claude/skills/advisor-council-for-big-decisions .claude/skills/council .claude/agents "${CLAUDE_CONFIG_DIR:-$HOME/.claude}"/skills/advisor-council-for-big-decisions "${CLAUDE_CONFIG_DIR:-$HOME/.claude}"/skills/council "${CLAUDE_CONFIG_DIR:-$HOME/.claude}"/agents 2>/dev/null`.
- How many agent files exist at each level: `ls .claude/agents/*.md 2>/dev/null | wc -l` and `ls "${CLAUDE_CONFIG_DIR:-$HOME/.claude}"/agents/*.md 2>/dev/null | wc -l`.
- Another skill or agent that already runs a panel (a "board", "panel", "second opinion" or "debate" in its description). Print each file's `name` and `description` lines and nothing below them:
  `awk 'FNR==1{n=0} /^---[[:space:]]*$/{n++; next} n==1 && /^(name|description):/{p=1; print FILENAME": "$0; next} n==1 && p && /^[[:space:]]/{print FILENAME": "$0; next} {p=0}' .claude/skills/*/SKILL.md .claude/agents/*.md "${CLAUDE_CONFIG_DIR:-$HOME/.claude}"/skills/*/SKILL.md "${CLAUDE_CONFIG_DIR:-$HOME/.claude}"/agents/*.md 2>/dev/null`
- A skill of the same name from a plugin enabled here: run from the project folder, `claude plugin list --json | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{let l;try{l=JSON.parse(s)}catch{}if(!Array.isArray(l))return console.log("plugin check could not run");for(const p of l){const r=p.readFromFolder||p.installPath,f=r&&require("path").join(r,process.argv[1]);if(p.enabled&&f&&require("fs").existsSync(f))console.log(p.id,f)}})' skills/advisor-council-for-big-decisions/SKILL.md` prints the plugin's id and the path of each copy, and nothing else. `claude plugin list` reports which plugins are enabled for the current folder and the folder each one loads from, so a disabled plugin, a plugin installed for another repository and an old version left after an update do not count. When it prints `plugin check could not run` or an error such as `claude: command not found`, Detect says the plugin check could not run, and the item gets no plugin mark ([docs/facts.md](../docs/facts.md), "Claude Code: installed plugins and their skills").

The menu marks the domain **have** when the pack's folder and the `council` skill exist and at least three seats are in place; **partly** when only some of that is true, or another skill already runs a panel; and **not yet** otherwise. When nothing marks it **have** and that plugin line prints a copy, the menu says **a plugin provides one** instead of **not yet**, or **partly (a plugin provides one)** instead of **partly**, so what is missing stays in view, and it does not offer the kit's copy as a second.

## Ask

1. **"Does a decision of this weight come up in your work?"** Count the answer against your spec: a solo maker choosing a product, a price or a stack says yes; someone who never chooses between options says no.
   - Yes: take the pack. Recommended when your work in `adoption/spec.md` includes choices that cost weeks or money.
   - No: skip it. Recommended when it does not.
   - Not sure: skip it for now; it comes back in update mode.
   - Default when skipped: not taken.
2. **"Which seats?"** (only on a yes)
   - All eight. About 540 tokens every session (estimate): the descriptions of the eight seats, about 60 each, and the entry. Recommended when your decisions touch money, design and law as well as strategy.
   - Three: the skeptic, the architect and the operator. About 190 tokens (estimate). Recommended for a first adoption.
   - Not sure: three.
   - Default when skipped: three.
3. **"Where?"**
   - This project only: `.claude/`. Recommended when your decisions concern one project.
   - Every project: your user folder. Recommended when you decide across several.
   - Not sure: this project only.
   - Default when skipped: this project only.

## Needs

- Claude Code. The council starts its seats as subagents. Whether claude.ai's chat app has subagents is an open question ([docs/facts.md](../docs/facts.md), "Claude Code: where skills, agents and instruction files load from"), so claude.ai gets the council skill only, and you run the seats by hand.
- SkillSpector for the scan, row 1 of your plan ([SkillSpector](skillspector.md)).

## Steps

1. **Claude:** runs `vet-and-adopt` on `catalog/packs/advisor-council-for-big-decisions/`: scans it with SkillSpector (`skillspector scan catalog/packs/advisor-council-for-big-decisions --no-llm`), triages the findings, and recommends the decision. Your own scan is the one that decides.
2. **Claude:** copies the entry `SKILL.md` and the `skills/` folder to `<where>/skills/advisor-council-for-big-decisions/`; `stubs/council/SKILL.md` to `<where>/skills/council/SKILL.md`; and the seats you chose from `agents/` to `<where>/agents/`. It shows the list first and saves on your yes.
3. **Claude:** records the decision, the seats, the scope and the undo in `adoption/decisions.md`.

**Or as a Claude Code plugin**, in place of step 2. The plugin is the whole domain as it is: ADOPT, never ADAPT, with all 8 of its agents, about 538 tokens every session (estimate: the entry's and each agent's description; a stub you start by name adds none, as its description stays out of context, though `plugin details` counts it; names are not counted, and plugin step 3's `claude plugin details` gives Claude Code's own figure), for every project (`--scope user`), whatever you answered to "Where?". In a plugin every name starts with `advisor-council-for-big-decisions:`, so you type `/advisor-council-for-big-decisions:council`. If this domain is already in your skills folder as a copy, take the copy out first (its Undo): both would load, under two names. A plugin from a folder loads from that folder at every session start, so it is installed from a snapshot in your setup holding the files checked before your scan, never from the kit folder itself, where a later `git pull` would change it unscanned.

1. **Claude:** before the scan in step 1, runs `claude plugin marketplace list --json`: a `my-studio-os` whose `path` is not `<setup>/adoption/plugins` stops the route here (uninstall each `<name>@my-studio-os` that `claude plugin list --json` shows, then `claude plugin marketplace remove my-studio-os`). Then `node tools/plugin-snapshot.mjs . <setup> advisor-council-for-big-decisions`, shown to you: it checks the kit's plugin file by file against the pack (the entry with its skills, 1 stub and 8 agents), refuses any other file and any `plugin.json` key that could load more, and prints a hash.
2. **Claude:** after step 1, on your yes, runs it again with `--yes --expect <that hash>`: it writes the snapshot only if the files are still those it checked before your scan. A refusal or an error stops the route, with nothing installed.
3. **Claude:** runs `claude plugin marketplace add <setup>/adoption/plugins` if it is not there yet, `claude plugin install advisor-council-for-big-decisions@my-studio-os --scope user` on your yes, and `claude plugin details advisor-council-for-big-decisions@my-studio-os`, shown to you: 2 skills (the entry and its stub) and 8 agents, no hooks, no MCP servers, no LSP servers. Anything else stops the route.
4. **Claude:** runs `claude plugin list --json > <setup>/adoption/plugins/list.json` in the setup, adds the row to `adoption/decisions.md` and records it: `node tools/installed.mjs record <setup> pack-advisor-council-for-big-decisions ADOPT --plugin advisor-council-for-big-decisions@my-studio-os --plugin-version <its version in list.json> --scope user`; then `node tools/installed.mjs check <setup> pack-advisor-council-for-big-decisions --plugins-json <setup>/adoption/plugins/list.json`: anything but "it loads from its snapshot folder" stops the route, through the Undo. The plugin loads in a new session, or after `/reload-plugins`.

**If a first install stops after plugin step 2, before step 4's record** (an update stops through the Undo): Claude runs `claude plugin uninstall advisor-council-for-big-decisions@my-studio-os --scope user --keep-data` if it was installed, then `node tools/plugin-snapshot.mjs --remove <setup> advisor-council-for-big-decisions --yes`, and adds a row to `adoption/decisions.md` saying why.

**To update the plugin:** `git pull` in the kit folder first, then plugin step 1, step 1 (a new scan) and plugin step 2; then `claude plugin marketplace update my-studio-os` and plugin steps 3 (from `claude plugin details`) and 4 again.

## Check

1. The files exist at the paths you chose, and each seat file you took is in `agents/`.

   Without Claude, on either route, a copy or the plugin, the entry's `name:` and `description:` lines:

   ```check
   run: grep -cE '^(name: advisor-council-for-big-decisions[[:space:]]*|description: .+)$' "$(entry advisor-council-for-big-decisions/SKILL.md skills/advisor-council-for-big-decisions/SKILL.md)"
   expect: 2
   ```

2. **you:** in a new session, say "convene the council on: should I <a small real decision>". Expected: Claude names the seats it picked and the ones it left out, starts the picked seats, and returns one line per seat, the conflicts, a recommendation, and the decision handed back to you.
3. If the answer comes in one voice without starting any seat, or names a seat you did not take, the item is not done: the plan row stays unticked, and the seat list is the first thing to look at.
- **As a plugin:** plugin step 4's list and check, with the same answer; the rest of the Check is the same.

## Undo

- **Claude:** deletes `advisor-council-for-big-decisions` and `council` from `skills/` and the seat files it copied from `agents/`.
- **Claude:** adds a row to `adoption/decisions.md` saying it was removed.
- **If it came in as a plugin:** `node tools/installed.mjs undo <setup> pack-advisor-council-for-big-decisions` shows what goes and prints the command; run `claude plugin uninstall advisor-council-for-big-decisions@my-studio-os --scope user --keep-data`, then `claude plugin list --json > <setup>/adoption/plugins/list.json` and `node tools/installed.mjs undo <setup> pack-advisor-council-for-big-decisions --yes --plugins-json <setup>/adoption/plugins/list.json`, then `node tools/plugin-snapshot.mjs --remove <setup> advisor-council-for-big-decisions --yes`, and add the row to `adoption/decisions.md`. When no kit plugin is left, `claude plugin marketplace remove my-studio-os`, and the snapshot folder can go.

## Watch out

- **Every seat's description loads every session.** All eight cost about 540 tokens every session (estimate) together with the entry; three cost about 190. The council's instructions load only when it runs.
- **A debate costs about seats times rounds.** Four seats over two rounds are eight subagent runs.
- **Parallel agents have a rate cost of their own.** Many seats at once can reach a session limit; a cap per round is cheap insurance.
- **A brief that reads like agreement has lost its point.** If it shows no conflict, ask for the disagreements again.
- **Company rules:** every seat gets the same context, and that context is session content, which Claude Code sends over the network ([docs/facts.md](../docs/facts.md), "Claude Code: plans, account, attribution and where session content goes"). Check your company's data rules before a question names anything they keep inside.
