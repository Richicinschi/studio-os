---
id: pack-app-legal-privacy-terms-store-review
module: domains
checked: 2026-11-10
tokens:
  light: 53
  standard: 53
  full: 53
---

# Domain: app legal, privacy policy, terms and store review

## Why

- **The problem:** an app that collects any data needs a privacy policy and terms that match what the code does, and both stores check it. A maker without a lawyer on call writes the text from a template, then finds out at review time that it says something the app does not do.
- **The reason:** this pack gives Claude fifteen legal skills for an app, each a short procedure. Representative jobs: draft or update a privacy policy and terms (`legal-doc-draft`), scan the code for what the app really collects (`legal-data-surface-scan`), grade the policy against those findings (`legal-flow-grader`), check the Apple and Google store gates (`legal-apple-gate`, `legal-play-gate`), and run the whole suite for one verdict before submission, SHIP, FIX FIRST or BLOCKED (`legal-signoff-orchestrator`).
- **The cost of skipping it:** the policy is judged by feel, a store rejects the submission late, or the policy promises something the code does not keep.
- **The principle:** [evidence before claims](../PRINCIPLES.md#evidence-before-claims). The suite checks the policy against what the code collects before it calls a document ready, and it marks every legal statement it has not confirmed against a source.

## Detect

Read-only: presence and versions, never the contents of your files.

- The pack, at project and user level: `ls -d .claude/skills/app-legal-privacy-terms-store-review "${CLAUDE_CONFIG_DIR:-$HOME/.claude}"/skills/app-legal-privacy-terms-store-review 2>/dev/null`.
- The standalone stub: `ls -d .claude/skills/legal-signoff-orchestrator "${CLAUDE_CONFIG_DIR:-$HOME/.claude}"/skills/legal-signoff-orchestrator 2>/dev/null`.
- Tools the pack's scripts use: `node --version` (the data-surface scripts need Node 18 or newer). Optional, for the binary scans only: `docker --version | head -1`. The skills carry no `requires` list; these are the tools named in the skill files.
- Another skill that already does legal or privacy review, from its front matter only:
  `awk 'FNR==1{n=0} /^---[[:space:]]*$/{n++; next} n==1 && /^(name|description):/{p=1; print FILENAME": "$0; next} n==1 && p && /^[[:space:]]/{print FILENAME": "$0; next} {p=0}' .claude/skills/*/SKILL.md "${CLAUDE_CONFIG_DIR:-$HOME/.claude}"/skills/*/SKILL.md 2>/dev/null | grep -iE 'privacy|terms of service|gdpr|legal|store review'`
- A skill of the same name from a plugin enabled here: run from the project folder, `claude plugin list --json | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{let l;try{l=JSON.parse(s)}catch{}if(!Array.isArray(l))return console.log("plugin check could not run");for(const p of l){const r=p.readFromFolder||p.installPath,f=r&&require("path").join(r,process.argv[1]);if(p.enabled&&f&&require("fs").existsSync(f))console.log(p.id,f)}})' skills/app-legal-privacy-terms-store-review/SKILL.md` prints the plugin's id and the path of each copy, and nothing else. `claude plugin list` reports which plugins are enabled for the current folder and the folder each one loads from, so a disabled plugin, a plugin installed for another repository and an old version left after an update do not count. When it prints `plugin check could not run` or an error such as `claude: command not found`, Detect says the plugin check could not run, and the item gets no plugin mark ([docs/facts.md](../docs/facts.md), "Claude Code: installed plugins and their skills").

The menu marks the domain **have** when the pack's folder exists; **partly** when another skill already does legal or privacy review and the pack is absent; and **not yet** otherwise. When nothing marks it **have** and that plugin line prints a copy, the menu says **a plugin provides one** instead of **not yet**, or **partly (a plugin provides one)** instead of **partly**, so what is missing stays in view, and it does not offer the kit's copy as a second.

## Ask

1. **"Do you publish an app that collects data or has an account, a subscription or analytics?"**
   - Yes: take the pack. Recommended when `adoption/spec.md` names an app, a store listing, a privacy policy or terms of service as part of your work.
   - No: skip it. Recommended otherwise.
   - Not sure: skip it for now; it comes back in update mode.
   - Default when skipped: not taken.
2. **"Where?"** (only on a yes)
   - This project only. Recommended when one app needs the review.
   - Every project, in your user folder. Recommended when you publish several apps.
   - Not sure: this project only.
   - Default when skipped: this project only.
3. **"Take the one-word command for the full sign-off?"** (only on a yes)
   - Yes: the stub `legal-signoff-orchestrator`, which sends Claude into the pack's sign-off skill. You start it by name: Claude cannot start it itself, so its description never loads and it costs 0 tokens every session. Recommended when you want a single verdict before each submission.
   - No: Claude finds the skill through the pack's entry. Recommended when you only draft documents.
   - Not sure: yes.
   - Default when skipped: no.

## Needs

- Node 18 or newer for the scripts in `legal-data-surface-scan` and `legal-play-gate` (`run_mobsf.mjs` uses Node's built-in `fetch`, `FormData` and `Blob`). They read your project files and print JSON; no packages to install.
- Docker, only for the two optional binary scans of a built app (`run_exodus.mjs` pulls an image on first use; `run_mobsf.mjs` talks to a MobSF server and needs `MOBSF_API_KEY`). When a tool is missing, the script says it was skipped and the review reports partial coverage; it does not claim full coverage.
- I found no "Without local tools" section in these skills. On claude.ai, without file access or Node, Claude can draft and review documents you paste in, but cannot run the code scan.
- SkillSpector for the scan, row 1 of your plan ([SkillSpector](skillspector.md)).

## Steps

1. **Claude:** runs `vet-and-adopt` on `catalog/packs/app-legal-privacy-terms-store-review/`: scans it with SkillSpector (`skillspector scan catalog/packs/app-legal-privacy-terms-store-review --no-llm`), triages the findings, and recommends the decision.
2. **Claude and you:** read the scripts the pack ships together before anything is copied. Six files hold code, all `.mjs`: five in `skills/legal-data-surface-scan/scripts/` (`scan_pubspec.mjs`, `scan_android_manifest.mjs`, `scan_ios_privacy.mjs`, `run_exodus.mjs`, `run_mobsf.mjs`) and one in `skills/legal-play-gate/scripts/` (`emit_play_csv.mjs`). `run_exodus` starts Docker and `run_mobsf` calls a server address; `vet-and-adopt` reads those lines with you.
3. **Claude:** copies the entry `SKILL.md` and the `skills/` folder to `<where>/skills/app-legal-privacy-terms-store-review/`, and, on a yes to question 3, `catalog/packs/app-legal-privacy-terms-store-review/stubs/legal-signoff-orchestrator/SKILL.md` to `<where>/skills/legal-signoff-orchestrator/SKILL.md`. The pack has no agents. It shows the list first and saves on your yes.
4. **Claude:** records the decision, the scope, the tools found and the undo in `adoption/decisions.md`.

**Or as a Claude Code plugin**, in place of step 3. The plugin is the whole domain as it is: ADOPT, never ADAPT, with no agents, about 53 tokens every session (estimate: the entry's description; a stub you start by name adds none, as its description stays out of context, though `plugin details` counts it; names are not counted, and plugin step 3's `claude plugin details` gives Claude Code's own figure), for every project (`--scope user`), whatever you answered to "Where?". In a plugin every name starts with `app-legal-privacy-terms-store-review:`, so you type `/app-legal-privacy-terms-store-review:legal-signoff-orchestrator`. If this domain is already in your skills folder as a copy, take the copy out first (its Undo): both would load, under two names. A plugin from a folder loads from that folder at every session start, so it is installed from a snapshot in your setup holding the files checked before your scan, never from the kit folder itself, where a later `git pull` would change it unscanned.

1. **Claude:** before the scan in step 1, runs `claude plugin marketplace list --json`: a `my-studio-os` whose `path` is not `<setup>/adoption/plugins` stops the route here (uninstall each `<name>@my-studio-os` that `claude plugin list --json` shows, then `claude plugin marketplace remove my-studio-os`). Then `node tools/plugin-snapshot.mjs . <setup> app-legal-privacy-terms-store-review`, shown to you: it checks the kit's plugin file by file against the pack (the entry with its skills, 1 stub), refuses any other file and any `plugin.json` key that could load more, and prints a hash.
2. **Claude:** after step 2, on your yes, runs it again with `--yes --expect <that hash>`: it writes the snapshot only if the files are still those it checked before your scan. A refusal or an error stops the route, with nothing installed.
3. **Claude:** runs `claude plugin marketplace add <setup>/adoption/plugins` if it is not there yet, `claude plugin install app-legal-privacy-terms-store-review@my-studio-os --scope user` on your yes, and `claude plugin details app-legal-privacy-terms-store-review@my-studio-os`, shown to you: 2 skills (the entry and its stub) and 0 agents, no hooks, no MCP servers, no LSP servers. Anything else stops the route.
4. **Claude:** runs `claude plugin list --json > <setup>/adoption/plugins/list.json` in the setup, adds the row to `adoption/decisions.md` and records it: `node tools/installed.mjs record <setup> pack-app-legal-privacy-terms-store-review ADOPT --plugin app-legal-privacy-terms-store-review@my-studio-os --plugin-version <its version in list.json> --scope user`; then `node tools/installed.mjs check <setup> pack-app-legal-privacy-terms-store-review --plugins-json <setup>/adoption/plugins/list.json`: anything but "it loads from its snapshot folder" stops the route, through the Undo. The plugin loads in a new session, or after `/reload-plugins`.

**If a first install stops after plugin step 2, before step 4's record** (an update stops through the Undo): Claude runs `claude plugin uninstall app-legal-privacy-terms-store-review@my-studio-os --scope user --keep-data` if it was installed, then `node tools/plugin-snapshot.mjs --remove <setup> app-legal-privacy-terms-store-review --yes`, and adds a row to `adoption/decisions.md` saying why.

**To update the plugin:** `git pull` in the kit folder first, then plugin step 1, steps 1 to 2 (a new scan first) and plugin step 2; then `claude plugin marketplace update my-studio-os` and plugin steps 3 (from `claude plugin details`) and 4 again.

## Check

1. The files exist at the paths you chose, including `skills/legal-data-surface-scan/scripts/` with its five scripts.

   Without Claude, on either route, a copy or the plugin, the entry's `name:` and `description:` lines:

   ```check
   run: grep -cE '^(name: app-legal-privacy-terms-store-review[[:space:]]*|description: .+)$' "$(entry app-legal-privacy-terms-store-review/SKILL.md skills/app-legal-privacy-terms-store-review/SKILL.md)"
   expect: 2
   ```

2. **you:** in a new session, ask "is my privacy policy complete for what the app collects?". Expected: Claude opens the pack's entry, picks the privacy review skill (its use is "whether a privacy policy is complete, correct or ready to ship"), says what it needs from your project, and answers from your files.
3. If Claude answers from memory without opening the pack, the item is not done: the plan row stays unticked, and the folder name is the first thing to look at.
- **As a plugin:** plugin step 4's list and check, with the same answer; the rest of the Check is the same.

## Undo

- **Claude:** deletes the `app-legal-privacy-terms-store-review` folder from `skills/`, and the `legal-signoff-orchestrator` folder if it was copied.
- **you:** remove the zip from claude.ai's skill settings, if you uploaded one.
- **Claude:** adds a row to `adoption/decisions.md` saying it was removed.
- **If it came in as a plugin:** `node tools/installed.mjs undo <setup> pack-app-legal-privacy-terms-store-review` shows what goes and prints the command; run `claude plugin uninstall app-legal-privacy-terms-store-review@my-studio-os --scope user --keep-data`, then `claude plugin list --json > <setup>/adoption/plugins/list.json` and `node tools/installed.mjs undo <setup> pack-app-legal-privacy-terms-store-review --yes --plugins-json <setup>/adoption/plugins/list.json`, then `node tools/plugin-snapshot.mjs --remove <setup> app-legal-privacy-terms-store-review --yes`, and add the row to `adoption/decisions.md`. When no kit plugin is left, `claude plugin marketplace remove my-studio-os`, and the snapshot folder can go.

## Watch out

- **This is an automated review, not legal advice.** The pack's own description says so: a lawyer signs off. The verdict is firm (SHIP, FIX FIRST or BLOCKED, each finding tied to its clause and rule), but the suite signs nothing, and it gives no verdict on what it leaves to a lawyer or a registration (the company registration values, native-language legal wording, anything it marks low-confidence). Its law tables cover the Netherlands and the EU only, plus the Apple and Google rules. For an app offered elsewhere, the store-rule and data-collection checks still run, but it gives no verdict on that country's law, and the review's footer names the law it did not check.
- **Your app is an input; the example app is not yours.** Before any review, the sign-off skill builds an app fact sheet from your project (name, publisher, platforms, markets, audience, data collected, SDKs and hosting region, money) and asks only for what the project cannot tell it, marking the rest unknown. A skill run on its own gathers what it needs the same way. The worked verdicts in the references apply the law to one app, "the worked example", profiled in `skills/legal-guardrails/references/worked-example.md`: they show the reasoning, and Claude re-runs it on your fact sheet, where a different SDK or legal form can flip the outcome. For the Play data-safety form, `legal-play-gate` reads your own answers file, modelled on `skills/legal-play-gate/assets/data-safety-answers.example.json`; without one it emits the example's answers and warns that they are not your app's.
- **Credited text keeps its notices.** Some of the domain's text follows outside work under the MIT licence. Two files carry the copyright line and permission notice beside the passage they took over (`skills/legal-apple-gate/assets/app-privacy-label-template.md` and `skills/legal-terms-review-nl/assets/eu-safe-clauses.md`), and `skills/legal-guardrails/ATTRIBUTION.md` lists the credits ([the domain's SOURCE.md](../catalog/packs/app-legal-privacy-terms-store-review/SOURCE.md)). The licence asks that copies keep those notices, so leave them in those files, also when you fill the label template with your app's facts. For your own Terms of Service, `eu-safe-clauses.md` says you need not copy the MIT notice when you use its clauses §2 and §2a: two stock contract clauses are unlikely to be substantial portions of the software, and a credit line is optional.
- **The entry is the one cost every session:** about 53 tokens (estimate). Its index, about 1,200 tokens (estimate), loads when an app-legal task comes up, and each skill only when it is used. Figures are bytes divided by 4.
- **Your policy and code are session content.** What Claude reads goes over the network like any other session content ([docs/facts.md](../docs/facts.md), "Claude Code: plans, account, attribution and where session content goes"). The optional Docker scan pulls an image from the internet on first use. Check your company's data rules before you give Claude a client's app.
