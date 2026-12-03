---
id: receiving-code-review
module: 08-agents-and-council
checked: 2026-11-09
tokens:
  description: 64
  body: 1533
---

# Receiving a code review

## Why

- **The problem:** a review is a second view, and a second view can be wrong. Taken on trust, a wrong suggestion breaks code that worked; argued away, a right one is lost. The usual failure is agreeing out loud before checking anything.
- **The reason:** this skill gives Claude a fixed way to take feedback: read all of it, restate each point, check it against the code, then fix it, one item at a time with a test each, or push back with a technical reason. The skill asks Claude to stop everything on an unclear item until it is clarified, because items are often related.
- **The cost of skipping it:** each review point is acted on as written, so a suggestion that is wrong for your codebase goes in, or a correct one is lost in an argument. The kit has no story of its own for this item.
- **The principle:** [push back once, then do it](../PRINCIPLES.md#push-back-once-then-do-it). When a review point is wrong, Claude says so once, with the evidence, and then does what you decide.

## Detect

Read-only: names, descriptions, versions and counts, never a skill's instructions, and no network. `"${CLAUDE_CONFIG_DIR:-$HOME/.claude}"` is your user folder: `~/.claude`, unless `CLAUDE_CONFIG_DIR` moves it.

- The skill, at project and user level: `ls -d .claude/skills/receiving-code-review "${CLAUDE_CONFIG_DIR:-$HOME/.claude}/skills/receiving-code-review" 2>/dev/null`.
- Another skill that handles review feedback. This reader prints each file's `name` and `description` lines and nothing below them:
  `awk 'FNR==1{n=0} /^---[[:space:]]*$/{n++; next} n==1 && /^(name|description):/{p=1; print FILENAME": "$0; next} n==1 && p && /^[[:space:]]/{print FILENAME": "$0; next} {p=0}' .claude/skills/*/SKILL.md "${CLAUDE_CONFIG_DIR:-$HOME/.claude}"/skills/*/SKILL.md 2>/dev/null`
- A rule in your instruction files about review feedback or agreeing too readily: `grep -n -i -E 'review|feedback|absolutely right' CLAUDE.md AGENTS.md .claude/CLAUDE.md 2>/dev/null`.
- A skill of the same name from a plugin enabled here: run from the project folder, `claude plugin list --json | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{let l;try{l=JSON.parse(s)}catch{}if(!Array.isArray(l))return console.log("plugin check could not run");for(const p of l){const r=p.readFromFolder||p.installPath,f=r&&require("path").join(r,process.argv[1]);if(p.enabled&&f&&require("fs").existsSync(f))console.log(p.id,f)}})' skills/receiving-code-review/SKILL.md` prints the plugin's id and the path of each copy, and nothing else. `claude plugin list` reports which plugins are enabled for the current folder and the folder each one loads from, so a disabled plugin, a plugin installed for another repository and an old version left after an update do not count. When it prints `plugin check could not run` or an error such as `claude: command not found`, Detect says the plugin check could not run, and the item gets no plugin mark ([docs/facts.md](../docs/facts.md), "Claude Code: installed plugins and their skills").

The menu marks the item **have** when a skill of this name exists at either level; **partly** when another skill or an instruction-file rule covers how to take review feedback; and **not yet** otherwise. When nothing marks it **have** and that plugin line prints a copy, the menu says **a plugin provides one** instead of **not yet**, or **partly (a plugin provides one)** instead of **partly**, so what is missing stays in view, and it does not offer the kit's copy as a second.

## Ask

1. **"Take the skill for acting on review feedback?"** Recommended when your work is software, ML or data.
   - ADOPT the kit's copy as it is. Recommended when Detect says **not yet**.
   - Keep the skill you have. Recommended when Detect says **have**.
   - FOLD three lines into your instruction file: check each review point against the code before changing anything; push back with a technical reason when a point is wrong; fix one item at a time and test each. Recommended when Detect says **partly**, or when you want nothing more loading every session.
   - Skip.
   - Not sure: the recommended option above for what Detect found.
   - Skip for now: leave it open; nothing is set, and it comes back in a later wave.
   - Default when skipped: not taken.
2. **"Where?"** (only when the answer above was ADOPT)
   - Every project: your user folder's `skills/`. Recommended, because the skill works the same in every repository.
   - This project only: `.claude/skills/` in the repository.
   - claude.ai: uploaded as a custom skill, for reviews you work through there.
   - Not sure: every project, the recommended option.
   - Default when skipped: every project.

## Needs

- Claude Code, or claude.ai with code execution turned on, which custom skills need ([docs/facts.md](../docs/facts.md), "claude.ai: custom skills and the built-in document skills").
- SkillSpector v2.13.6 for the scan, row 1 of your plan ([SkillSpector](skillspector.md)). The install, pinned by its full commit, is the same on every system, once uv is installed: `! uv tool install --python 3.13 git+https://github.com/NVIDIA/skillspector.git@e2674da339b0bddc6e565d059c0577c6d9cd25da`. On Windows, run `$env:PYTHONUTF8=1` in PowerShell before a scan.
- The `gh` command line, signed in, only for the skill's last section, which replies inside GitHub review threads through GitHub's replies endpoint. How to install `gh` and sign in is in [docs/facts.md](../docs/facts.md), "Installing the tools on Windows, macOS and Linux", and the endpoint in "GitHub: replying to a review comment".

## Steps

1. **Claude:** runs `vet-and-adopt` on `catalog/skills/receiving-code-review/` (`SKILL.md`): scans it with SkillSpector and hands the report to the kit's comparer (`skillspector scan catalog/skills/receiving-code-review --no-llm --format json | node tools/scan-compare.mjs receiving-code-review - --root catalog/skills/receiving-code-review`, with `PYTHONUTF8=1` first on Windows), triages the findings, and recommends SKIP, FOLD, ADAPT or ADOPT against what Detect found. The kit's record of its scan, with SkillSpector v2.13.6 on 2026-11-26, is `SAFE` at 0/100 with no findings (`tools/export/scans.json`); with the pinned version the comparer prints `known: 0, moved: 0, reworded: 0, new: 0`. Your own scan is the one that decides.
2. **Claude:** prepares the copy, and shows you every change before saving:
   - **the metadata block:** its author line names the studio; Claude writes yours, and keeps the name, description and body;
   - **the instruction-file rule it leans on:** the skill says the studio's instruction files forbid "You're absolutely right!". If Detect found no such line in yours, Claude offers to add one, or to drop those words from the skill, so it does not cite a rule you do not have;
   - **the last section,** on replying in GitHub review threads: kept if you review on GitHub, cut otherwise;
   - **keep:** the response pattern (read, understand, verify, evaluate, respond, implement), the stop on unclear items, the checks before taking an outside reviewer's suggestion, and the order of fixes.
3. **Claude:** saves it at `~/.claude/skills/receiving-code-review/` or `.claude/skills/receiving-code-review/`. For claude.ai, it zips the folder instead.
4. **you:** (claude.ai only) upload the zip through Customize > Skills > "+" > "+ Create skill" > "Upload a skill".
5. **Claude:** records the decision, the scope and the undo in `adoption/decisions.md`.

## Check

1. The folder exists at the level you chose, with `SKILL.md` in it.
2. **you:** in a new session, paste a short review of a recent change with two points, one of them wrong for your code (for example, "remove this function", when something still calls it). Expected: Claude restates each point, searches the code before changing anything, pushes back on the wrong point with the reason (it found the caller), fixes the other one, and opens with neither thanks nor "You're absolutely right".
3. claude.ai: the same paste in a new chat gives the same behaviour.

For ADOPT and ADAPT, `tools/check-setup.mjs` counts the installed copy's `name:` and `description:` lines:

```check
when: ADOPT ADAPT
run: grep -cE '^(name: receiving-code-review[[:space:]]*|description: .+)$' "$(installed receiving-code-review/SKILL.md)"
expect: 2
```

If Claude agrees and starts changing code before checking, or removes the function that is still called, the item is not done: the plan row stays unticked, and whether the skill loaded at all (its folder and `name:` line) is the first thing to look at.

## Undo

- **Claude:** deletes the `receiving-code-review` folder from the level it went to, or the lines it added to your instruction file for FOLD.
- **you:** in claude.ai, open the skill in Customize > Skills, where you uploaded it, and turn it off with its toggle, or delete it with the "..." button next to the toggle ([docs/facts.md](../docs/facts.md), "claude.ai: custom skills and the built-in document skills").
- **Claude:** adds a row to `adoption/decisions.md` saying it was removed.

## Watch out

- **Its description loads every session:** about 59 tokens (an estimate, bytes divided by 4). Its body (its instructions), about 1,480 tokens (estimate), loads only when it is used.
- **Two copies answer the same feedback.** If you also have another skill that does the same job, both descriptions load. Keep one.
- **It forbids thanks.** Its replies to review state the fix and leave out gratitude. In a team that reads those replies, some people find that curt; it is the kit's choice, and yours to keep or soften in your copy.
- **It weighs sources differently.** It trusts feedback from you after it understands it, checks an outside reviewer's suggestion against the codebase first, and stops to ask you when outside feedback conflicts with a decision you made earlier.
- **Company rules:** a review that came from a colleague is their work; pasting it into a personal account or a claude.ai Project may be outside your data rules.
