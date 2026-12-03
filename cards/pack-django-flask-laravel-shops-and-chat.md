---
id: pack-django-flask-laravel-shops-and-chat
module: domains
checked: 2026-11-09
tokens:
  light: 45
  standard: 45
  full: 45
---

# Domain: Django, Flask and Laravel back ends, shops, chat and jobs

## Why

- **The problem:** a web back end that runs for you alone breaks when real people use it. A migration changes the wrong table, two buyers get the last item, a payment is marked paid because a browser reached a success page, a chat message arrives twice, and a job that retries sends the same email again. A non-coder who builds with Claude does not know to ask about these.
- **The reason:** this pack gives Claude three skills, each a written procedure: layout, migrations, tests, secrets and one-version-at-a-time upgrades for Django, Flask and Laravel; orders, stock reservation, the payment boundary, content models, admin roles and restored backups for a shop or content system; and chat, live updates and background jobs, with a choice of polling, server-sent events or WebSocket, safe retries and a test with two clients.
- **The cost of skipping it:** Claude writes each of these from memory, and the gaps (money stored as decimals, webhooks that are not checked, jobs with no dead-letter list) show up with real orders and real users.
- **The principle:** [evidence before claims](../PRINCIPLES.md#evidence-before-claims). The skills take a test baseline before a change, compare after it, and list what was not run instead of saying it works.

## Detect

Read-only: presence and versions, never the contents of your code. Tools the skills use, printed as found or not found:

- `python --version 2>/dev/null || python3 --version`, `php --version | head -1` and `composer --version`. Which ones matter depends on your framework.
- The pack, at project and user level: `ls -d .claude/skills/django-flask-laravel-shops-and-chat "${CLAUDE_CONFIG_DIR:-$HOME/.claude}"/skills/django-flask-laravel-shops-and-chat 2>/dev/null`.
- Another skill that already covers the same jobs, from front matter only. Print each file's `name` and `description` lines and nothing below them:
  `awk 'FNR==1{n=0} /^---[[:space:]]*$/{n++; next} n==1 && /^(name|description):/{p=1; print FILENAME": "$0; next} n==1 && p && /^[[:space:]]/{print FILENAME": "$0; next} {p=0}' .claude/skills/*/SKILL.md "${CLAUDE_CONFIG_DIR:-$HOME/.claude}"/skills/*/SKILL.md 2>/dev/null | grep -iE 'django|flask|laravel|shop|checkout|payment|chat|websocket|queue'`
- A skill of the same name from a plugin enabled here: run from the project folder, `claude plugin list --json | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{let l;try{l=JSON.parse(s)}catch{}if(!Array.isArray(l))return console.log("plugin check could not run");for(const p of l){const r=p.readFromFolder||p.installPath,f=r&&require("path").join(r,process.argv[1]);if(p.enabled&&f&&require("fs").existsSync(f))console.log(p.id,f)}})' skills/django-flask-laravel-shops-and-chat/SKILL.md` prints the plugin's id and the path of each copy, and nothing else. `claude plugin list` reports which plugins are enabled for the current folder and the folder each one loads from, so a disabled plugin, a plugin installed for another repository and an old version left after an update do not count. When it prints `plugin check could not run` or an error such as `claude: command not found`, Detect says the plugin check could not run, and the item gets no plugin mark ([docs/facts.md](../docs/facts.md), "Claude Code: installed plugins and their skills").

The menu marks the domain **have** when the pack's folder exists; **partly** when another skill already covers one of these frameworks, shops or chat and the pack is absent; and **not yet** otherwise. When nothing marks it **have** and that plugin line prints a copy, the menu says **a plugin provides one** instead of **not yet**, or **partly (a plugin provides one)** instead of **partly**, so what is missing stays in view, and it does not offer the kit's copy as a second.

## Ask

1. **"Do you build or run a Django, Flask or Laravel site, an online shop, a chat or a job queue?"**
   - Yes: take the pack. Recommended when `adoption/spec.md` names one of these frameworks, a shop, a content system, live updates or background jobs as part of your work.
   - No: skip it. Recommended otherwise.
   - Not sure: skip it for now; it comes back in update mode.
   - Default when skipped: not taken.
2. **"Where?"** (only on a yes)
   - This project only. Recommended when one project is the back end.
   - Every project, in your user folder. Recommended when you build back ends in several.
   - Not sure: this project only.
   - Default when skipped: this project only.

## Needs

- The framework you work in (Django or Flask with Python, or Laravel with PHP and `composer`), a database, and the framework's test runner. The conventions skill lists the framework as its requirement; the other two skills name no program. A payment provider account in test mode is needed only if you build a shop.
- Only the conventions skill has a "Without local tools" section. On claude.ai it asks you to paste the lock file, the settings with secrets removed, the failing traceback and the test output, and to run the commands it gives you. The other two skills have no such section, so there Claude can plan and write code and you run it.
- SkillSpector for the scan, row 1 of your plan ([SkillSpector](skillspector.md)).

## Steps

1. **Claude:** runs `vet-and-adopt` on `catalog/packs/django-flask-laravel-shops-and-chat/`: scans it with SkillSpector (`skillspector scan catalog/packs/django-flask-laravel-shops-and-chat --no-llm`), triages the findings, and recommends the decision. Your own scan is the one that decides.
2. **Claude and you:** look for code files in the pack with `find catalog/packs/django-flask-laravel-shops-and-chat -type f \( -name '*.mjs' -o -name '*.py' -o -name '*.sh' -o -name '*.js' -o -name '*.ts' -o -name '*.php' \)`. It found none in the version this card was written against: the skills are written procedures with commands for you to run. If it finds any in your copy, read them together before the copy.
3. **Claude:** copies the entry `SKILL.md` and the `skills/` folder to `<where>/skills/django-flask-laravel-shops-and-chat/`. The pack has no agents and no standalone stubs. It shows the list first and saves on your yes.
4. **Claude:** records the decision, the scope and the undo in `adoption/decisions.md`.

**Or as a Claude Code plugin**, in place of step 3. The plugin is the whole domain as it is: ADOPT, never ADAPT, with no agents, about 45 tokens every session (estimate: the entry's description; names are not counted, and plugin step 3's `claude plugin details` gives Claude Code's own figure), for every project (`--scope user`), whatever you answered to "Where?". In a plugin every name starts with `django-flask-laravel-shops-and-chat:`. If this domain is already in your skills folder as a copy, take the copy out first (its Undo): both would load, under two names. A plugin from a folder loads from that folder at every session start, so it is installed from a snapshot in your setup holding the files checked before your scan, never from the kit folder itself, where a later `git pull` would change it unscanned.

1. **Claude:** before the scan in step 1, runs `claude plugin marketplace list --json`: a `my-studio-os` whose `path` is not `<setup>/adoption/plugins` stops the route here (uninstall each `<name>@my-studio-os` that `claude plugin list --json` shows, then `claude plugin marketplace remove my-studio-os`). Then `node tools/plugin-snapshot.mjs . <setup> django-flask-laravel-shops-and-chat`, shown to you: it checks the kit's plugin file by file against the pack (the entry with its skills), refuses any other file and any `plugin.json` key that could load more, and prints a hash.
2. **Claude:** after step 2, on your yes, runs it again with `--yes --expect <that hash>`: it writes the snapshot only if the files are still those it checked before your scan. A refusal or an error stops the route, with nothing installed.
3. **Claude:** runs `claude plugin marketplace add <setup>/adoption/plugins` if it is not there yet, `claude plugin install django-flask-laravel-shops-and-chat@my-studio-os --scope user` on your yes, and `claude plugin details django-flask-laravel-shops-and-chat@my-studio-os`, shown to you: 1 skill (the entry) and 0 agents, no hooks, no MCP servers, no LSP servers. Anything else stops the route.
4. **Claude:** runs `claude plugin list --json > <setup>/adoption/plugins/list.json` in the setup, adds the row to `adoption/decisions.md` and records it: `node tools/installed.mjs record <setup> pack-django-flask-laravel-shops-and-chat ADOPT --plugin django-flask-laravel-shops-and-chat@my-studio-os --plugin-version <its version in list.json> --scope user`; then `node tools/installed.mjs check <setup> pack-django-flask-laravel-shops-and-chat --plugins-json <setup>/adoption/plugins/list.json`: anything but "it loads from its snapshot folder" stops the route, through the Undo. The plugin loads in a new session, or after `/reload-plugins`.

**If a first install stops after plugin step 2, before step 4's record** (an update stops through the Undo): Claude runs `claude plugin uninstall django-flask-laravel-shops-and-chat@my-studio-os --scope user --keep-data` if it was installed, then `node tools/plugin-snapshot.mjs --remove <setup> django-flask-laravel-shops-and-chat --yes`, and adds a row to `adoption/decisions.md` saying why.

**To update the plugin:** `git pull` in the kit folder first, then plugin step 1, steps 1 to 2 (a new scan first) and plugin step 2; then `claude plugin marketplace update my-studio-os` and plugin steps 3 (from `claude plugin details`) and 4 again.

## Check

1. The files exist at the paths you chose, including the three skill files under `skills/`.

   Without Claude, on either route, a copy or the plugin, the entry's `name:` and `description:` lines:

   ```check
   run: grep -cE '^(name: django-flask-laravel-shops-and-chat[[:space:]]*|description: .+)$' "$(entry django-flask-laravel-shops-and-chat/SKILL.md skills/django-flask-laravel-shops-and-chat/SKILL.md)"
   expect: 2
   ```

2. **you:** in a new session, say "two people can buy the last item in my shop at the same time". Expected: Claude opens the pack's entry, picks the shop and CMS skill, reads it in full, and builds a reserve-then-commit step for stock that it tests with two simultaneous purchases.
3. If Claude answers from memory without opening the pack, the item is not done: the plan row stays unticked, and the folder name is the first thing to look at.
- **As a plugin:** plugin step 4's list and check, with the same answer; the rest of the Check is the same.

## Undo

- **Claude:** deletes the `django-flask-laravel-shops-and-chat` folder from `skills/`.
- **Claude:** adds a row to `adoption/decisions.md` saying it was removed.
- **If it came in as a plugin:** `node tools/installed.mjs undo <setup> pack-django-flask-laravel-shops-and-chat` shows what goes and prints the command; run `claude plugin uninstall django-flask-laravel-shops-and-chat@my-studio-os --scope user --keep-data`, then `claude plugin list --json > <setup>/adoption/plugins/list.json` and `node tools/installed.mjs undo <setup> pack-django-flask-laravel-shops-and-chat --yes --plugins-json <setup>/adoption/plugins/list.json`, then `node tools/plugin-snapshot.mjs --remove <setup> django-flask-laravel-shops-and-chat --yes`, and add the row to `adoption/decisions.md`. When no kit plugin is left, `claude plugin marketplace remove my-studio-os`, and the snapshot folder can go.

## Watch out

- **The entry is the one cost every session:** about 45 tokens (estimate, bytes divided by 4). Its index, about 297 tokens (estimate), loads when a task reaches the pack, and each skill only when it is used.
- **Your code and data are session content.** Files, error logs and fixtures that Claude reads go over the network like any other session content ([docs/facts.md](../docs/facts.md), "Claude Code: plans, account, attribution and where session content goes"). Check your company's data rules before you open code or a database dump that holds customer data. The shop skill says never to paste real card numbers or live secret keys into the chat; keep that rule.
- **Real databases, money and people need your approval.** The skills say to ask first before a migration on real data, a deploy, a delete, a refund, a charge, or mail and notifications to real recipients, and to work in test mode or on a copy by default. Keep that behaviour when you adapt them.
- **Tax and law stay with a person.** The shop skill gives no tax or legal advice and points to an accountant and a legal review; live payments and tax correctness are outside what it can verify.
- **Neighbouring skills are not in this pack.** The skills point to separate skills for API design, login and web security. Those are in a different pack; without them Claude works from the notes in these three.
- **Sample names.** The skills mention files called `CONVENTIONS-NOTES.md`, `shop-notes.md` and `realtime-notes.md`, an `AGENTS.md` rules file, and the studio's own legal skills. Replace those names with yours.
