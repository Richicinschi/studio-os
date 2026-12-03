---
id: pack-python-backend-fastapi-docker-agents
module: domains
checked: 2026-11-09
tokens:
  light: 36
  standard: 36
  full: 36
---

# Domain: Python back ends, FastAPI, Docker and AI agents

## Why

- **The problem:** a Python back end that works on your laptop is not yet one you can run for other people. Packaging, logging, health checks, a container that runs as root and an AI agent with no tests are the gaps a first version leaves, and a non-coder who builds with Claude does not know to ask about them.
- **The reason:** this pack gives Claude four skills, each a written procedure with templates: set up a Python project with `uv`, `ruff` and `pytest`; build a FastAPI service with structured logging, health checks, error handlers and middleware; harden a Docker image with multi-stage builds, a non-root user and no secrets in layers; and build an AI agent in Python with Pydantic AI, with tools, structured output and tests.
- **The cost of skipping it:** Claude writes each of these from memory, in whatever style it last saw, and the gaps show up when the service is live.
- **The principle:** [evidence before claims](../PRINCIPLES.md#evidence-before-claims). The skills end in checks you can run (a health endpoint, the container's user, the test run) instead of a statement that it works.

## Detect

Read-only: presence and versions, never the contents of your code. Tools the skills use, printed as found or not found:

- `python --version 2>/dev/null || python3 --version`, and `uv --version`, `docker --version` and `node --version` (the last one only matters for the Node Docker template).
- The pack, at project and user level: `ls -d .claude/skills/python-backend-fastapi-docker-agents "${CLAUDE_CONFIG_DIR:-$HOME/.claude}"/skills/python-backend-fastapi-docker-agents 2>/dev/null`.
- Another skill that already covers the same jobs, from front matter only. Print each file's `name` and `description` lines and nothing below them:
  `awk 'FNR==1{n=0} /^---[[:space:]]*$/{n++; next} n==1 && /^(name|description):/{p=1; print FILENAME": "$0; next} n==1 && p && /^[[:space:]]/{print FILENAME": "$0; next} {p=0}' .claude/skills/*/SKILL.md "${CLAUDE_CONFIG_DIR:-$HOME/.claude}"/skills/*/SKILL.md 2>/dev/null | grep -iE 'python|fastapi|docker|pydantic'`
- A skill of the same name from a plugin enabled here: run from the project folder, `claude plugin list --json | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{let l;try{l=JSON.parse(s)}catch{}if(!Array.isArray(l))return console.log("plugin check could not run");for(const p of l){const r=p.readFromFolder||p.installPath,f=r&&require("path").join(r,process.argv[1]);if(p.enabled&&f&&require("fs").existsSync(f))console.log(p.id,f)}})' skills/python-backend-fastapi-docker-agents/SKILL.md` prints the plugin's id and the path of each copy, and nothing else. `claude plugin list` reports which plugins are enabled for the current folder and the folder each one loads from, so a disabled plugin, a plugin installed for another repository and an old version left after an update do not count. When it prints `plugin check could not run` or an error such as `claude: command not found`, Detect says the plugin check could not run, and the item gets no plugin mark ([docs/facts.md](../docs/facts.md), "Claude Code: installed plugins and their skills").

The menu marks the domain **have** when the pack's folder exists; **partly** when another skill already covers Python, FastAPI or Docker and the pack is absent; and **not yet** otherwise. When nothing marks it **have** and that plugin line prints a copy, the menu says **a plugin provides one** instead of **not yet**, or **partly (a plugin provides one)** instead of **partly**, so what is missing stays in view, and it does not offer the kit's copy as a second.

## Ask

1. **"Do you build or run Python back ends, containers or AI agents?"**
   - Yes: take the pack. Recommended when `adoption/spec.md` names an API, a Python service, a Dockerfile or an AI agent as part of your work.
   - No: skip it. Recommended otherwise.
   - Not sure: skip it for now; it comes back in update mode.
   - Default when skipped: not taken.
2. **"Where?"** (only on a yes)
   - This project only. Recommended when one project is the Python service.
   - Every project, in your user folder. Recommended when you build Python services in several.
   - Not sure: this project only.
   - Default when skipped: this project only.

## Needs

- Python 3.11 or newer for the project setup skill; `uv` for installing packages; `docker` to build and run images. Which of these a task needs depends on the skill. None of the four skills has a "Without local tools" section, so on claude.ai Claude can write the files and explain the commands, and you run them on your own computer.
- A model provider key if you build an AI agent: the agent skill's examples call a hosted model, and the key stays in your environment, not in the code.
- SkillSpector for the scan, row 1 of your plan ([SkillSpector](skillspector.md)).

## Steps

1. **Claude:** runs `vet-and-adopt` on `catalog/packs/python-backend-fastapi-docker-agents/`: scans it with SkillSpector (`skillspector scan catalog/packs/python-backend-fastapi-docker-agents --no-llm`), triages the findings, and recommends the decision. Your own scan is the one that decides.
2. **Claude and you:** read the code files the pack ships, together. They are templates, and they run only when a project copies them: `skills/production-fastapi/templates/` holds `error_handlers.py`, `health_checks.py`, `logging_config.py` and `middleware.py`; `skills/production-docker/templates/` holds a Dockerfile for Python, one for Node, a compose file and a `.dockerignore`; `skills/modern-python/templates/` holds a Dependabot file and a pre-commit file.
3. **Claude:** copies the entry `SKILL.md` and the `skills/` folder to `<where>/skills/python-backend-fastapi-docker-agents/`. The pack has no agents and no standalone stubs. It shows the list first and saves on your yes.
4. **Claude:** records the decision, the scope and the undo in `adoption/decisions.md`.

**Or as a Claude Code plugin**, in place of step 3. The plugin is the whole domain as it is: ADOPT, never ADAPT, with no agents, about 36 tokens every session (estimate: the entry's description; names are not counted, and plugin step 3's `claude plugin details` gives Claude Code's own figure), for every project (`--scope user`), whatever you answered to "Where?". In a plugin every name starts with `python-backend-fastapi-docker-agents:`. If this domain is already in your skills folder as a copy, take the copy out first (its Undo): both would load, under two names. A plugin from a folder loads from that folder at every session start, so it is installed from a snapshot in your setup holding the files checked before your scan, never from the kit folder itself, where a later `git pull` would change it unscanned.

1. **Claude:** before the scan in step 1, runs `claude plugin marketplace list --json`: a `my-studio-os` whose `path` is not `<setup>/adoption/plugins` stops the route here (uninstall each `<name>@my-studio-os` that `claude plugin list --json` shows, then `claude plugin marketplace remove my-studio-os`). Then `node tools/plugin-snapshot.mjs . <setup> python-backend-fastapi-docker-agents`, shown to you: it checks the kit's plugin file by file against the pack (the entry with its skills), refuses any other file and any `plugin.json` key that could load more, and prints a hash.
2. **Claude:** after step 2, on your yes, runs it again with `--yes --expect <that hash>`: it writes the snapshot only if the files are still those it checked before your scan. A refusal or an error stops the route, with nothing installed.
3. **Claude:** runs `claude plugin marketplace add <setup>/adoption/plugins` if it is not there yet, `claude plugin install python-backend-fastapi-docker-agents@my-studio-os --scope user` on your yes, and `claude plugin details python-backend-fastapi-docker-agents@my-studio-os`, shown to you: 1 skill (the entry) and 0 agents, no hooks, no MCP servers, no LSP servers. Anything else stops the route.
4. **Claude:** runs `claude plugin list --json > <setup>/adoption/plugins/list.json` in the setup, adds the row to `adoption/decisions.md` and records it: `node tools/installed.mjs record <setup> pack-python-backend-fastapi-docker-agents ADOPT --plugin python-backend-fastapi-docker-agents@my-studio-os --plugin-version <its version in list.json> --scope user`; then `node tools/installed.mjs check <setup> pack-python-backend-fastapi-docker-agents --plugins-json <setup>/adoption/plugins/list.json`: anything but "it loads from its snapshot folder" stops the route, through the Undo. The plugin loads in a new session, or after `/reload-plugins`.

**If a first install stops after plugin step 2, before step 4's record** (an update stops through the Undo): Claude runs `claude plugin uninstall python-backend-fastapi-docker-agents@my-studio-os --scope user --keep-data` if it was installed, then `node tools/plugin-snapshot.mjs --remove <setup> python-backend-fastapi-docker-agents --yes`, and adds a row to `adoption/decisions.md` saying why.

**To update the plugin:** `git pull` in the kit folder first, then plugin step 1, steps 1 to 2 (a new scan first) and plugin step 2; then `claude plugin marketplace update my-studio-os` and plugin steps 3 (from `claude plugin details`) and 4 again.

## Check

1. The files exist at the paths you chose, including the four skill files under `skills/`.

   Without Claude, on either route, a copy or the plugin, the entry's `name:` and `description:` lines:

   ```check
   run: grep -cE '^(name: python-backend-fastapi-docker-agents[[:space:]]*|description: .+)$' "$(entry python-backend-fastapi-docker-agents/SKILL.md skills/python-backend-fastapi-docker-agents/SKILL.md)"
   expect: 2
   ```

2. **you:** in a new session, say "I want to put my FastAPI app in a Docker image". Expected: Claude opens the pack's entry, picks the Docker skill, reads it in full, and builds on a multi-stage image that runs as a non-root user.
3. If Claude writes a Dockerfile without opening the pack, the item is not done: the plan row stays unticked, and the folder name is the first thing to look at.
- **As a plugin:** plugin step 4's list and check, with the same answer; the rest of the Check is the same.

## Undo

- **Claude:** deletes the `python-backend-fastapi-docker-agents` folder from `skills/`.
- **Claude:** adds a row to `adoption/decisions.md` saying it was removed.
- **If it came in as a plugin:** `node tools/installed.mjs undo <setup> pack-python-backend-fastapi-docker-agents` shows what goes and prints the command; run `claude plugin uninstall python-backend-fastapi-docker-agents@my-studio-os --scope user --keep-data`, then `claude plugin list --json > <setup>/adoption/plugins/list.json` and `node tools/installed.mjs undo <setup> pack-python-backend-fastapi-docker-agents --yes --plugins-json <setup>/adoption/plugins/list.json`, then `node tools/plugin-snapshot.mjs --remove <setup> python-backend-fastapi-docker-agents --yes`, and add the row to `adoption/decisions.md`. When no kit plugin is left, `claude plugin marketplace remove my-studio-os`, and the snapshot folder can go.

## Watch out

- **The entry is the one cost every session:** about 36 tokens (estimate, bytes divided by 4). Its index, about 398 tokens (estimate), loads when a task reaches the pack, and each skill only when it is used.
- **Your code is session content.** Files Claude reads from your service go over the network like any other session content ([docs/facts.md](../docs/facts.md), "Claude Code: plans, account, attribution and where session content goes"). Check your company's data rules before you open code that holds customer data.
- **The modern-python skill does not migrate a project on its own.** It starts a migration off pip or Poetry only when you ask.
- **Keys and images.** The Docker skill says to pass secrets with BuildKit mounts so they stay out of image layers. Keep that rule when you adapt it.
- **Author field and sample names.** The skills carry the studio's author name in their front matter, and the agent examples name particular hosted models. Replace the author with yours, and check the model names against what your provider offers today.
