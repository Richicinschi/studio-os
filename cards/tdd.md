---
id: tdd
module: 09-data-work
checked: 2026-11-09
tokens:
  description: 65
  body: 1969
---

# Test-driven development

## Why

- **The problem:** code that was never tested fails in front of the people who use it. In data work that is a transformation run on real data before anyone checked it against a known input and output, or an agent whose tool calls into an API or a database were never tested ([module 09, The problem](../modules/09-data-work/README.md#the-problem)).
- **The reason:** the skill asks Claude to write one failing test, watch it fail, write the least code that makes it pass, and repeat, one behaviour at a time ("red, then green"). A test you watched fail has proved it can catch the break it names; a test written after the code passes at once and proves nothing.
- **The cost of skipping it:** a check that cannot fail is decoration. The studio had a run pass every one of its checks while the change it made would have deleted about 190 pages ([the green run](../examples/green-run-that-would-have-deleted.md)).
- **The principle:** [evidence before claims](../PRINCIPLES.md#evidence-before-claims). The red step is the evidence that a test can fail; only after it does green mean something.

## Detect

Read-only: folder names, the front matter of skills and agents (their name, description and version), never a skill's body, a data file or a credential. No network.

- Your user folder: `U="${CLAUDE_CONFIG_DIR:-$HOME/.claude}"` (`%USERPROFILE%\.claude` on Windows, unless `CLAUDE_CONFIG_DIR` moves it).
- A skill of the same name: `ls -d .claude/skills/tdd "$U/skills/tdd" 2>/dev/null`. If one exists, its version: `awk '/^---$/{n++; next} n==1' <its SKILL.md> | grep -E 'version:'`. The kit's copy is `1.1.0`; `1.0.0` is an earlier copy.
- Another skill or agent doing the same job, read from front matter only (the lines between the first two `---`); it prints the matching file names:
  `for f in .claude/skills/*/SKILL.md "$U"/skills/*/SKILL.md .claude/agents/*.md "$U"/agents/*.md; do awk '/^---$/{n++; next} n==1' "$f" 2>/dev/null | grep -qiE 'test.?driven|test.?first|red.?green' && echo "$f"; done`
- A test-first rule in an instruction file: `grep -inE 'test.?first|failing test|red.?green' CLAUDE.md AGENTS.md 2>/dev/null`.
- A skill of the same name from a plugin enabled here: run from the project folder, `claude plugin list --json | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{let l;try{l=JSON.parse(s)}catch{}if(!Array.isArray(l))return console.log("plugin check could not run");for(const p of l){const r=p.readFromFolder||p.installPath,f=r&&require("path").join(r,process.argv[1]);if(p.enabled&&f&&require("fs").existsSync(f))console.log(p.id,f)}})' skills/tdd/SKILL.md` prints the plugin's id and the path of each copy, and nothing else. `claude plugin list` reports which plugins are enabled for the current folder and the folder each one loads from, so a disabled plugin, a plugin installed for another repository and an old version left after an update do not count. When it prints `plugin check could not run` or an error such as `claude: command not found`, Detect says the plugin check could not run, and the item gets no plugin mark ([docs/facts.md](../docs/facts.md), "Claude Code: installed plugins and their skills").

The menu marks the item **have** when a `tdd` skill at `1.1.0` is in place, or another test-first skill; **partly** when a `1.0.0` copy or only an instruction-file rule is there; **not yet** otherwise. When nothing marks it **have** and that plugin line prints a copy, the menu says **a plugin provides one** instead of **not yet**, or **partly (a plugin provides one)** instead of **partly**, so what is missing stays in view, and it does not offer the kit's copy as a second.

## Ask

1. **"Take tdd?"** Recommended when your work is software, ML or data.
   - ADAPT: the kit copy with your test runner and your instruction file in place of the studio's. Recommended when Detect says **not yet** and you write code that must keep working.
   - ADOPT as it is: the body as it ships; Claude still replaces the front matter's studio lines (step 3).
   - FOLD: add only what you lack to the test-first skill you have, for example the vertical slices and the per-cycle checklist, or the checklists into a `1.0.0` copy. Recommended when Detect says **partly**, or **have** through another skill.
   - Skip. Recommended when Detect says **have** with this skill at `1.1.0`, or when you write no code.
   - Not sure: the recommended option above for what Detect found: ADAPT when Detect says **not yet**, with the runner line shown before it is saved.
   - Skip for now: leave it open; nothing is set, and it comes back in a later wave.
   - Default when skipped: not taken.
2. **"How strict?"** (for ADAPT, ADOPT or FOLD)
   - Strict, as shipped: code written before its test is deleted and written again from the test. Recommended for code other people run.
   - Strict for production code, loose for exploration: a notebook or a spike may come first, and is thrown away before the real code is written test-first. The skill's own table allows it, answering "I need to explore first" with "Good. Discard the exploration and begin with a test."
   - Not sure: strict, the recommended option; loosening it later is one line.
   - Default when skipped: strict.
3. **"Where?"**
   - This project: `.claude/skills/tdd/` in the repository.
   - Every project: `~/.claude/skills/tdd/`. Recommended when you write tests in more than one repository.
   - Not sure: every project, the recommended option, when you write tests in more than one repository; otherwise this project, the narrower choice.
   - Default when skipped: this project.

## Needs

- Nothing beyond Claude Code, plus the test runner your project already uses. The kit does not cover a particular test runner or its install; your project's own setup is the source.
- SkillSpector, for the scan in step 1: row 1 of your plan ([docs/facts.md](../docs/facts.md), "Installing SkillSpector").

## Steps

1. **Claude:** runs `vet-and-adopt` on the kit copy, `catalog/skills/tdd/`: `skillspector scan catalog/skills/tdd --no-llm` (on Windows, `PYTHONUTF8=1` first, as docs/facts.md shows), the triage, and a recommendation of SKIP, FOLD, ADAPT or ADOPT against what Detect found. It reads the copy's `version:` line first: `1.1.0` is the kit's copy; `1.0.0` is an earlier one.
2. **you:** tell Claude the command that runs your tests, and the one that runs a single test, if your runner has one.
3. **Claude:** on your yes, writes the copy for your setup and shows you the change before it saves it:
   - the description's triggers in your words, and your runner in place of the two the studio names there for its own stacks;
   - the planning step's pointer to `AGENTS.md` and `CONTEXT.md` changed to your own instruction file, and to a glossary if you keep one;
   - the front matter's author changed to yours;
   - the section "Run the tests in this studio", which names the studio's two stacks (`flutter test` and GUT): your runner's commands;
   - the strictness you chose in question 2;
   - `tests.md`, `mocking.md`, `refactoring.md` and `writing-good-tests.md` kept.
4. **Claude:** for FOLD, adds only the missing parts to your existing skill, each under a line naming where it came from.
5. **Claude:** records the decision, the scope, the strictness, the scan result and the undo in `adoption/decisions.md`.

## Check

1. **you:** in a new session, ask for a small function test-first, for example "add a function that turns a list of amounts into a total, test-first".
2. Expected, in this order: Claude asks which interface and which behaviours to test; writes one test; runs it and shows it failing for the expected reason (the function does not exist yet); then writes the least code and shows the same test passing.

For ADOPT and ADAPT, `tools/check-setup.mjs` counts the installed copy's `name:` and `description:` lines:

```check
when: ADOPT ADAPT
run: grep -cE '^(name: tdd[[:space:]]*|description: .+)$' "$(installed tdd/SKILL.md)"
expect: 2
```

If Claude writes the function before the test, or never shows a failing run, the item is not done: the plan row stays unticked. Look first at whether the skill loaded at all: its description may not match the way you phrased the request.

## Undo

- **Claude:** deletes `.claude/skills/tdd/` or `~/.claude/skills/tdd/`, whichever scope you chose. For FOLD, it removes the sections it added, which `adoption/decisions.md` names.
- **Claude:** adds the removal to `adoption/decisions.md`. Tests the skill helped you write stay; they are your code now.

## Watch out

- **Context cost:** the description loads every session, about 60 tokens; the body, about 1,950 tokens, loads when the skill runs, and `writing-good-tests.md` adds about 2,110 more when Claude writes or changes tests. All three are estimates (bytes divided by 4).
- **The law is strict on purpose:** "You wrote code first? Delete it and begin again from a test." If that does not fit how you work, settle it in question 2 rather than letting Claude decide case by case.
- **The planning step waits for you.** Before the first test, it asks you to confirm the interface and which behaviours matter. In a long run you will not watch, put those answers in the request.
- **One copy of each skill.** If you also have another skill that does test-first work, it answers the same requests. Keep one, or Claude chooses between two on every request.
- **An older copy may differ.** A copy whose front matter says `version: 1.0.0` is an earlier copy; the kit now ships `1.1.0`. The maintainers' latest scan result is in the skill's `SOURCE.md` ("Last scan"); it is text only, with no scripts. Your own scan of the copy you take is the one that decides ([docs/facts.md](../docs/facts.md), "Installing SkillSpector").
