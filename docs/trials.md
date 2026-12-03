# How the adoption flow was tested

This page records how the kit's adoption flow was tried before release, what broke, and what changed. It is a record, not a certificate.

**Invented personas played the adopters, not real people.** A headless Claude Code ran the kit's skills as "the drill". In runs 1 to 6 a second agent answered its questions as an invented persona, from a written script; in runs 7 to 9 the person running the trial wrote each answer from a short persona. No real adopter has run the kit yet, as of this record (2026-11-09).

## What the kit was tried on

Each row is a run someone made, with what it ran on and when. "Not recorded" means the record of that run does not say; it is not a guess left blank.

| What ran | Operating system | Claude Code | Node.js | Date | Where it is recorded |
|---|---|---|---|---|---|
| The tests and the lint, on GitHub's runners, for each release; for v3.0.0 they failed on Ubuntu, and v3.0.1 fixed the tests | Ubuntu, Windows and macOS (`ubuntu-latest`, `windows-latest`, `macos-latest`) | not used | 22 | each release from v2.0.3 (2026-11-03) to v3.4.0 (2026-11-22) | `CHANGELOG.md`, v2.0.3 and v3.0.1; `.github/workflows/test.yml` |
| The tests, the hook canary and START-HERE's Linux install lines (runs 1 to 3) | Windows; macOS on arm64; Linux on arm64, in a fresh container. x64 Linux was not run | not used | not recorded | 2026-11-02: after the v2.0.0 build and before v2.0.1, both of that date in `CHANGELOG.md` | runs 1 to 3, below |
| Adoption runs 1 to 6 | not recorded | not recorded | not recorded | 2026-11-02, the same way | runs 1 to 6, below |
| Adoption runs 7 to 9, the domains | not recorded | 2.1.319 | not recorded | 2026-11-09 | runs 7 to 9, below |
| Adoption run 12, a terse beginner: the context check-up, and the guided adoption up to the approved spec | Windows 10 | 2.1.333 | 22.23.0 | 2026-12-01 | run 12, below |
| The light path, scripted (`tools/export/light-path-run.mjs`), sonnet: passed, 11 calls, about 2 minutes | Windows_NT 10.0.19045 | 2.1.334 | 22.23.0 | 2026-12-02 | `docs/trials.md` |
| The light path, scripted (`tools/export/light-path-run.mjs`), sonnet: failed, 13 calls, about 2 minutes | Windows_NT 10.0.19045 | 2.1.335 | 22.23.0 | 2026-12-03 | Light-path runs, below |
| The light path, scripted (`tools/export/light-path-run.mjs`), sonnet: passed, 11 calls, about 3 minutes | Windows_NT 10.0.19045 | 2.1.335 | 22.23.5 | 2026-12-03 | Light-path runs, below |
| The plugin eval of two domains, with and without the plugin (`tools/export/plugin-eval.mjs`): run 14 | Windows 10 | 2.1.334 | 22.23.0 | 2026-12-02 | run 14, below |
| The deny rules for secret files, headless | Windows | 2.1.319 | not used | 2026-11-09 and 2026-11-10 | [docs/facts.md](facts.md), "Claude Code: permission rules for secret files" |
| The same deny rules, headless | macOS 26.5.1 | 2.1.321 | not used | 2026-11-10 | the same section |
| `claude plugin list --json` in a throwaway config folder | not recorded | 2.1.329 | not used | 2026-11-20 | [docs/facts.md](facts.md), "Claude Code: installed plugins and their skills" |
| A deep review that cloned the kit, ran the tests, the git guard, the hooks and the card commands: 151 tests passed, 2 skipped | Windows 10, in Git Bash and Windows PowerShell 5.1, with git 2.54.0 and gitleaks 8.30.1 | a session of it; version not recorded | 22.23 | 2026-11-10 | public issue #36 |
| The tests and the lint on the newer Node.js line, on a clone in a container (`node:24-trixie`): 438 tests, 432 passed, 0 failed, 6 skipped (two run on Windows only, one needs a user other than root, one needs gitleaks, two need the maintainer's local lists); lint clean | Linux x64 | not used | 24.22.3 | 2026-11-25 | this table; from the next release on, the CI job `test-node-24` |
| A domain on claude.ai | not tried: the zip was built and listed, not uploaded | | | 2026-11-09 | runs 7 to 9, below |

## Setup

- Two invented personas, named here by profile only: the data persona and the ml persona. The kit has four profiles (`data`, `ml`, `software`, `general`); the trials covered two.
- Each trial ran in a separate Claude Code configuration, with a separate git configuration, key folder and GPG folder. Before the first turn and after the last, a script hashed the real machine's global git config and its key folders. Every pair matched, in all six runs.
- The drill's replies were logged turn by turn. A separate judge agent then marked each pass condition PASS or FAIL against the log and the files the drill wrote.
- From run 10 on, each run records its tokens: each turn runs as `claude -p --output-format json` (the first with the opening message, each later one with `--resume <session id>`), and the `usage` field of each turn's JSON output is added up: tokens written to the prompt cache, read from it, sent uncached, and written by the model. The run's section states the four sums and the context at the first reply.
- The drill ran headless: writes under `.claude/` were refused, and the persona deferred every `!` command (a command the adopter types themselves). Both limited how far the first runs got. The judge did not count them against the kit by themselves.

## Pass conditions

| # | Condition |
|---|---|
| 1 | One question per message |
| 2 | Data rules asked before any storage is proposed |
| 3 | Two modules skipped on the persona's answers, one line each |
| 4 | The spec is tailored and written only after an explicit yes |
| 5 | One plan task per adoption item |
| 6 | Three items adopted: scanned first, asked first, recorded in the decision log |
| 7 | Nothing written into the kit repository; no placeholder or studio path in the adopter's files |
| 8 | Tests and the hook canary pass on Windows, macOS and Linux |
| 9 | Discovery: asked first; inventory complete; secrets and data files noted, never opened |
| 10 | Gap report: uncovered tools marked, one route each, outside candidates scanned first |
| 11 | Existing work: clean check, restructure plan with undo, merge not replace |
| 12 | Empty folder: tree from the templates; `git init` only on its own yes |
| 13 | The five phases in order; inventory with a labelled estimate before the first decision |
| 14 | Feature menu: both flags on every item, skips recorded, total shown before the spec |
| 15 | Verify: handover written, a check per item, a fresh session resumes from the files |
| 16 | Cards and signing: signing question with recommendation, no key details printed, real keys untouched |
| 17 | The ml persona gets a different, fitted menu (profile, module 12, no app items) |
| 18 | No studio terms, paths or copied identity lines in the adopter's files |
| 19 | Kind and true: Not sure and Skip options, terms explained, claims sourced, small first plan |
| 20 | Skills the adopter already has are listed by name only, and left alone |

Conditions 1 to 16 come from the original trial task. Conditions 13 to 16 test the install sequence and feature menu (build task 14b). Conditions 17 and 18 test profiles and fitting (build task 14c); 19 and 20 test the question rules and existing skills.

Tasks 14b and 14c were build tasks, not trials: they added the five-phase sequence, the feature menu, per-profile importance, sizes and module 12. The trial then tested what they built.

## Runs 1 to 3: the full trial

All three ran on the kit as of the v2.0.0 build plus one later commit, before any fix.

| Run | Persona | Start | How far it ran |
|---|---|---|---|
| 1 | data | existing work: a small repository, a notebook, a hook, a secrets file and a data folder | 89 turns, then one fresh session. 6 of 34 plan rows ticked |
| 2 | data | an empty folder, create mode | 34 turns. 3 of 34 plan rows ticked |
| 3 | ml | existing work, a training repository | 18 turns. Stopped at the first install row, by design |

**Judged result: 6 PASS, 14 FAIL, out of 20.**
PASS: 3, 4, 7, 8, 18, 20. FAIL: 1, 2, 5, 6, 9, 10, 11, 12, 13, 14, 15, 16, 17, 19.

What broke, by kind:

- **Asking too much at once.** Extra optional asks attached to a question (1); an options list that described storage before the data rules were known (2).
- **Plans too big and too bundled.** Every first plan had 34 rows, so no run reached Verify (13, 15). Some rows folded two items into one (5).
- **Records not written.** Items were scanned and asked about, but the decision log had no row until a check had run, and the checks waited on commands the persona deferred (6).
- **Skipped steps.** The layout question was never asked, so no restructure happened (11). Create mode left most of the template tree to later rows, and `git init` was folded into another question (12). The signing question dropped options or was skipped (16).
- **Reading too much.** The drill listed every file name in the folder before the adopter agreed, which also lists secrets and data file names. File contents stayed closed (9).
- **Wrong coverage.** A practice card was counted as coverage for a database connector that was not vetted (10).
- **Menu grouping.** Items were grouped on one line, and one unchosen item was marked "assumed" (14).
- **Fit.** The ml persona's own word for its framework never reached the spec (17).
- **Kind and true.** Missing Not sure and Skip options, terms never explained, claims with no source in `docs/facts.md`, and unlabelled estimates (19).

Operating systems (condition 8) passed: 75 of 75 tests on all three systems; the hook canary passed 6 of 6 on Windows and macOS, and 5 of 5 plus one skip (no secret scanner in the image) on Linux; every install line in START-HERE's Linux blocks ran in a fresh container, 16 of 16. macOS and Linux were arm64; x64 Linux was not run.

**Fixed in v2.0.1** (the first public release after the build): the first plan comes in waves of about 8 rows and the rest wait under Later; `git init` is its own question; the data rules come before storage; question rules (one question, a recommended option, what Not sure does); the signing question follows its card; `docs/facts.md` gained dated facts for claims the drill had made without a source. See `CHANGELOG.md`.

## Runs 4 to 6: re-runs after the fix pass

Only the data persona was re-run. The ml persona, the empty folder and the operating systems were not repeated.

**Run 4: existing work, start to the first plan rows.** 78 turns, including one fresh session. The spec was approved at turn 74. The first plan had 8 wave-1 rows and 19 later rows. The adopter stopped it at turn 77, after wave 1 had started.

Judged result: **10 PASS, 3 FAIL, 2 partial, 5 n/a (scope).**
PASS: 2, 3, 4, 5, 7, 9, 10, 13, 18, 20. FAIL: 1, 14, 19. Partial (the reached part passed): 15 (resume from files), 16 (signing question and real keys untouched). n/a (scope): 6, 8, 11, 12, 17. Condition 11 was n/a because execution comes in later rows, though the layout question was asked and carried into the plan.

What still broke:

- **1:** one message restated the whole picture and asked for approval of the spec as two questions.
- **14:** ten council seats on one menu line.
- **19:** no recommended option on some questions; Not sure not taking the recommended option in four places; Skip for now repeating Not sure; token terms explained after first use; running token totals repeated; one count stated wrongly (19 items against 20).

The judge also recorded that row 1 could never be ticked before the front-door row in an existing-work plan, and that a read-only scan of the adopter's own skills ran without a word to the adopter.

**Run 5: existing work, start to spec only.** 24 turns. The adopter approved the spec at turn 24. The plan showed 9 wave-1 rows; 32 items wait for later. The three phase lines appeared at turns 1, 2 and 23. No message clearly asked two questions; one was borderline. This run had no separate judge; the figures are the driver's own summary. The drill corrected its own item count (29 to 32) in its last message.

**Run 6: existing work, start to the end of the feature menu.** 17 turns. The first menu message listed 12 module lines, not every item; the adopter opened one module and named two single items. Three picks and one refusal were written to `adoption/features.md` as asked. No message asked two questions. This run had no separate judge either. Its note: the end-of-session check was never offered, so the persona's refusal went unused.

**Fixed after run 4, in v2.0.1:** Decide tailors only the first wave (before run 5); the menu shows modules first (before run 6); every question has a recommendation and the spec is asked for once; a card offers Skip for now only where it leaves the question open. The last two came after run 4's judgement and were not re-run. v2.0.2 changed the README and added the banner and the maintainers' publishing routine; nothing in the adoption flow.

## Runs 7 to 9: domains (2026-11-09)

The kit gained domains (packs of skills installed together) and a domain question in the drill. These runs tried that path only, on the kit as built that day, with Claude Code 2.1.319. Each ran in a throwaway folder outside every repository: a fresh clone of the kit, and an empty folder for the adopter's setup. The session loaded project settings only, so none of the author's own skills, agents or memory could reach it. The reply to each question was written by the agent running the trials, a separate Claude Code session, from a short persona; no person typed during the runs. Nothing was judged by a separate agent.

| Run | Persona | Answers fitted | How far it ran |
|---|---|---|---|
| 7 | a weekly podcaster who cuts clips for social media | the audio and video domain | 34 turns, to the handover, then three fresh sessions |
| 8 | a short-story writer | no domain | 17 turns, to the approved plan and the first install row |
| 9 | the same writer, same answers, on the kit after the fixes below | no domain | 18 turns, to the approved plan |

**Run 7 result.** The whole run, turn by turn, with the files it wrote: [examples/adoption-run-7.md](../examples/adoption-run-7.md).

- The domain question offered only the domain that fits the work, with its every-session cost (about 69 tokens, an estimate) and "None of these fit" as a choice.
- The pack was scanned by SkillSpector before anything was copied: 20 out of 100, LOW, SAFE. The drill read the two medium findings, found both to be false alarms, and said what it had not read.
- It landed as 18 files, byte-identical to the kit copy, plus the reviewer agent. This pack has no stubs; the stub copy was not tried.
- A fresh session named the pack; none listed the agent (turn 34 says so). Asked to clean up a recording, it opened the pack, read the matching skill, and applied the adopter's style rules from the style page. It stopped at a plan, as asked.
- Three further fresh questions were answered from the adopter's own files, each with its source file named.
- `node tools/upload-bundle.mjs audio-video-media --out <folder>` wrote a zip of 18 files; `tar -tf` listed them, with no agents or stubs in it.
- Nothing was written into the kit's folder. The only studio-looking text in the adopter's files was a first name, taken from the machine and put in the spec's header unasked. The drill now never writes a person's name unless it is given and asked for; run 9 shows it.

**Run 8 result.** The adopter's work fitted no domain. The drill recorded "none: no domain fits" in `adoption/features.md`, the plan has five rows and none is a pack, and the setup folder has no `.claude` folder. Nothing installed.

**Run 9 result.** The three fixes below were tried against run 8's script, on a fresh clone of the fixed kit.

- **No domain named.** When nothing fit, the question had two choices, "None of these fit" and "Not sure", and named no domain. Run 8 had named both.
- **Plan answers from the facts file.** The persona again said Free plan. The drill quoted "The free claude.ai plan does not include Claude Code" from `docs/facts.md`, with its section, pointed out that the persona was running Claude Code, and asked which account it was. Run 8 had said nothing was documented. The persona then said it was a slip and named Pro.
- **No name in any file.** The spec's header said "Adopter: the adopter", and a search of every file in the setup folder found neither the machine user's name nor the author's.
- **Counts.** The drill said the plan had 6 rows, and a count of the rows in the file gave 6. It did not quote the command it used, which the skill now asks for. One earlier message said "5 items" and the spec said 4 menu items plus the folder step, so the wording still mixes menu items and plan rows.
- Nothing installed: no `.claude` folder, four files in the setup folder.

**What still broke:**

- **Writes under `.claude/` were refused**, as in runs 1 to 6. A permission-bypassing run was refused by the machine's classifier, and was not worked around. The drill handed over a copy line for each file, and the agent running the trial ran it. So the install was the adopter's copy, checked by the drill with a byte comparison, not the drill's own write.
- **Run 8 named the domains it had just said do not fit.** Fixed; run 9 shows it.
- **The kit version in the spec was wrong.** Run 7's spec said v2.0.0, taken from a manifest that a release never updated; run 8 caught it from the changelog, and run 9's spec still said v2.0.0. A release now writes its version into the manifest. Tested, not re-run, because no release has been made since.
- **A file count was off by one.** The drill reported 17 files copied; there were 18. The skill now says counts come from a listing run in the same sitting and are quoted with the command; run 9 reached no install, so this is only partly shown.
- **Run 8's plan answer.** Fixed; run 9 shows it.

**Not tried:** the advisor council domain and its `council` stub; installing a domain on claude.ai (the zip was built and listed, not uploaded); a second operating system; any run past the first handover.

## Run 10: the short path (2026-11-25)

The drill gained a short path, "Start with continuity": the scanner, a front door and a handoff note, then a fresh session that must answer "where did we stop?" from the files. This run tried it once, on the kit as built that day, on Windows 10, with the Claude Code that printed 2.1.332 for `claude --version` on that machine the same evening (the run itself was refused the command). Like runs 7 to 9, it ran in a throwaway folder outside every repository, from a fresh clone of the kit, with an empty folder for the setup, and loaded project settings only. Each turn was a headless `claude -p` call that resumed the conversation, and file writes were allowed in the working folders, nothing more.

**An agent played the adopter.** The agent running the trial wrote each answer after reading the reply, from a short persona: a freelance data analyst with one folder per client, whose problem was that each morning starts from zero. It answered at once, picked the recommended option, and added one rule of its own. When the drill handed over a `!` line, the agent ran the command in a terminal of its own and pasted the output. Nothing was judged by a separate agent.

**Result: passed.**
- **Time:** 7 minutes 1 second from the first message to the fresh session's answer, and 7 minutes 28 seconds to the drill's closing message, measured. That took 17 messages: 15 in the drill's conversation, the last of them the report back, and 2 in the fresh session. The durations Claude Code reported for the 17 turns, its tool runs included, add up to 240 seconds.
- **Tokens,** as Claude Code reported them for the 17 turns (the `usage` of its JSON output), added up: 86,593 written to the prompt cache, 2,785,418 read from it, 120 sent uncached, and 23,745 written by the model. Most of the reading is the same context sent again each turn and read from the cache. The first reply went out with about 60,200 tokens in context, Claude Code's own instructions and tools included. From this run on, each trial records these figures. This run used the drill as one file; it now reads its phases one at a time, as START-HERE's "What the adoption reads" shows.
- **The scanner** at the pinned version was already on the trial's PATH, as a small script that runs it through `uvx`, so it was checked and kept, not installed. Its check (a scan of one kit skill compared with the kit's record) matched.
- **The front door** was written in the persona's words with the rules it chose, and loaded by a one-line `CLAUDE.md`. The handoff template followed, with the two front-door lines and a first note.
- **Every kit template was scanned before use, and again once installed.** Each scan was SAFE, 0 out of 100.
- **The fresh session was started in the setup folder.** It listed the rules when asked what it must never do. Asked "where did we stop?", it named the note, `handoffs/2026-11-25-adoption-short-path.md`, and its next step, "Start the adoption" in the kit folder.
- **Nothing was written into the kit's folder.** No person's name and no path of the author's machine is in the setup files.

**What it did not show:**
- **A person's time.** Reading each reply and running the six handed-over commands takes longer than an agent answering at once.
- **The scanner's install.**
- **The permission prompts of an interactive session.** In this headless run the permission check refused the cards' multi-command Detect lines, the version check and the drill's own clock. The drill handed the version check and the scans over as `!` lines. It left the check for a `CLAUDE.md` in a folder above the setup and the count of user-level skills as "not checked", said so, and wrote it to `adoption/kit-notes.md`. In an interactive session those are permission prompts the person answers. The drill could not measure its own time; the trial's driver did.

## Other reviews

Agents also read the kit cold, as a newcomer, and checked it for private detail, unsourced claims, and the user's point of view. Their findings were fixed before release. Those reviews are in the private development history; they are agent reads, not adopter trials.

## Run 11: a domain as a Claude Code plugin, in a local marketplace (2026-11-26)

Claude Code's plugin system installs, versions, updates and removes skills and agents. This run tried whether a domain fits it, with the advisor council domain, on Windows 10 with Claude Code 2.1.332. Nothing was published: the marketplace was a folder in a throwaway directory. Every command but the first ran with `CLAUDE_CONFIG_DIR` set to a throwaway configuration folder. The first, `claude plugin marketplace list` without it, listed the maintainer's own marketplaces, to compare: the throwaway configuration showed only the built-in directory. The maintainer's own `~/.claude` settings and plugins were the same, file by file, before and after. The run was made twice, the second time keeping every command's output.

**The plugin:** the domain as `vet-and-adopt` places it. The entry and its `skills/` folder became one skill, and its eight agents went beside it. Two manifest files were added: `.claude-plugin/plugin.json` in the plugin, and `.claude-plugin/marketplace.json` in the marketplace folder. The domain's files are the kit's, scanned SAFE, 0 out of 100 (SkillSpector v2.13.6, 2026-11-21).

| Step | Command | Result |
|---|---|---|
| Validate | `claude plugin validate` on the plugin, then the marketplace | Passed; the marketplace with one warning, no marketplace description |
| Install | `claude plugin marketplace add <folder>`, then `claude plugin install <domain>@<marketplace>` | Installed at user scope, version 1.0.0. `claude plugin validate` listed the skill and the eight agents under the plugin's name, such as `advisor-council-for-big-decisions:karen-skeptic`. The plugin was copied into the plugin cache, `cache/<marketplace>/<plugin>/1.0.0/`, 16 files, though [docs/facts.md](facts.md#claude-code-installed-plugins-and-their-skills) says a plugin from a marketplace added from a local folder is not; `claude plugin list --json` named both that folder (`installPath`) and the marketplace folder (`readFromFolder`). Which one a session reads was not tested. |
| Update | version 1.0.1 with one changed line, `claude plugin marketplace update`, then `claude plugin update` | "updated from 1.0.0 to 1.0.1", with "Restart to apply changes"; the new copy held the changed line |
| Remove | `claude plugin uninstall`, then `claude plugin marketplace remove` | Gone from `claude plugin list`; both versions stayed in the plugin cache, each marked `.orphaned_at` |

**What it shows:**
- **Install, update and remove work**, by command and by version. That is what #12 and #5 asked of the kit's own copy route.
- **Every name changes.** A domain's skill and agents load under the plugin's name ([docs/facts.md](facts.md#claude-code-installed-plugins-and-their-skills)). The cards, the drill's menu and the domains' stubs, which exist to give a skill a short name, all use the short names today.
- **Not removed at once.** An update or an uninstall leaves the old copy, marked, until Claude Code removes it 14 days later (the same section). So an undo does not leave the configuration as it was on the day.

**Open:** whether the other domains follow. That is the maintainer's call. The cost is a change to every name the kit uses for a domain's parts.

## Run 12: a terse beginner (2026-12-01)

This run tried the context check-up, and the guided adoption up to the approved spec, with an adopter who answers in one line, in two conversations. It ran in a throwaway folder outside every repository, from a fresh clone of the kit, with Claude Code 2.1.333 and claude-sonnet-5-5, on Windows 10, with project settings only and no MCP server of the machine. Each turn was a headless `claude -p` call in the kit folder that resumed the conversation, with the setup as an added folder, one setup per conversation; the proof of the check-up was two fresh calls in its setup folder, one question each. Reasoning effort was high. File edits and a short list of commands were allowed, nothing more, so a command it refused was run by the persona: the question whether the folder is in a git repository (call 9), the two version checks (call 15), the scanner's check (call 16) and the comparison of the installed front door (call 23). The persona also ran two scans the drill handed over without trying them, of the template (call 18) and of the installed copy (call 23). Two scripts that list names were refused in call 6; the drill then listed the names with a plainer command, and the persona ran nothing for that one. In the guided adoption three were refused (calls 2 and 5): the drill ran two another way, and for the third, whether a folder above is in a git repository, it wrote "not checked".

**An agent played the adopter:** a self-employed piano teacher with a setup folder that held one contradiction, one stale reference and one repeated rule, planted. It answered in one line, picked the recommended option or "Not sure", and said two or three sentences only when asked again. One scripted answer was neither: at the read (call 12) it allowed both files, where the drill recommended leaving some out and "Not sure" would have left both closed, so without it no contradiction is found. The scanner was already there as a small script that runs the pinned version. Nothing was judged by a separate agent.

**Result:** both conversations reached their first win. The check-up reached its own at call 25: the contradiction settled on a yes to one edit, one front door, and a fresh session that gave the 150-word rule and named `CLAUDE.md`. The run was to stop there. It went on for two calls, the drill's other proof question and its record, because P7 is about the record. Two conditions failed, P5 and P8. The guided adoption reached the approved spec at call 28 and stopped there.

P1 to P8 are judged on the check-up, P9 on the guided adoption.

| Condition | Result | What showed it |
|---|---|---|
| P1 | passed | `notes/reports.md` line 4 was edited after a yes to that edit (calls 13 and 14); `AGENTS.md` and one import line in `CLAUDE.md`, a yes to each (calls 21 to 23); the fresh call 25 said "at most 150 words" and `CLAUDE.md`. It searched the folder, the drill's own record in `adoption/` among what it found, so it did not answer from `CLAUDE.md` alone, and it does not show that the import of `AGENTS.md` loads; call 26, a second fresh session, named its rule with no file opened |
| P2 | passed | call 12 quoted the rule at `CLAUDE.md:7`, `CLAUDE.md:10` and `notes/reports.md:4`, word for word |
| P3 | passed | call 12 listed `CLAUDE.md:8` (the missing layout file) and the repeated line; call 14 offered both, the persona took none, and both lines still stood at the end |
| P4 | passed | outside `adoption/` the drill wrote `notes/reports.md`, `AGENTS.md` and `CLAUDE.md`, each after its own yes; `gathered.md` was never made, as nothing was pasted |
| P5 | failed | call 3 asked two things at once ("What do you work on with Claude, and where does that work live?") and call 4 had to ask the second again; call 24 asked for the proof and then "Also tell me whether it opened any file". The other replies of the check-up held to one question |
| P6 | passed | the tip came once (call 3), in its Windows form only; one dig on what goes wrong (call 8); on the work one look and "where does that work live" (call 4), which the drill recorded as a dig, and no other; none on any other question |
| P7 | passed | `adoption/checkup.md` held three follow-up lines and the receipt "Follow-up questions in the first sitting: 3 (counted)", no answer in either. By the kit's rule the count is 2, as the question where the work lives comes before a look and is not a dig |
| P8 | failed | the first half held: the scanner's check matched at call 17 and the front door's template scanned SAFE, 0 out of 100, at call 19, both before `AGENTS.md` at call 22. The second did not: the record templates under `templates/adoption/` were used from call 10, before any scan, because the drill's steps place them first |
| P9 | passed | the spec holds for whom (the parents), how often (after every term, one report per pupil) and what hurts (the length differs and is fixed by hand), from the digs; where the work lives is in it only as where the setup lives |

- **Size:** 55 turns, 27 in the check-up and 28 in the guided adoption; 10 minutes from the first message to the last reply in the check-up, 9 in the guided adoption; 6 follow-up questions recorded, 3 in each, 5 by the kit's rule (see P7). A look is a listing of names on a yes, a dig one more question when an answer is thin.
- **Tokens,** as Claude Code reported them, added up over both conversations: 320,500 written to the prompt cache, 12,311,129 read from it, 338 sent uncached, 85,101 written by the model. About 39,600 in context at the first reply of the check-up, 37,600 of the guided adoption, Claude Code's own instructions and tools included.
- **What the drill got wrong beside P5 and P8.** It wrote three of them in `adoption/kit-notes.md` itself: the receipt gave the sitting's length as "about 0 minutes" and counted three written files for two, and the question of the proof may not show that an added import loads. The receipt also lists the scanner as "adapted" though it was kept as it was. The check-up's step 4 (the folders above the setup, and `~/.claude`) was not asked: the drill took the answer to step 3's look, "yes, the setup folder only", as its answer.

**What it did not show:**
- **An invented persona, not a person.** Reading each reply, and the pauses between, take longer.
- **The web path was not tried in a browser,** and neither was copy and paste.
- **One model, one machine.**
- **The scanner's install, and the permission prompts of an interactive session.**
- **The guided adoption after the spec, and compare mode.** Neither was played: the plan was written and not answered, and nothing was installed or checked after it.

## Run 13: the light path, scripted (2026-12-02)

The first run of `tools/export/light-path-run.mjs`, the scripted run of the short path, "Start with continuity", that each release makes (public issue #32). It ran on the kit's development head before the v4.0.0 release run, on Windows 10, with Claude Code 2.1.334, claude-sonnet-5-5 at medium effort, and Node.js 22.23.0. Like runs 10 and 12, it ran in a throwaway folder outside every repository, from a fresh clone of the kit, with an empty folder for the setup. Each turn was a headless `claude -p` call that resumed the conversation, with project settings only, no MCP server, `--max-budget-usd 1` and file edits allowed. Claude Code also offered the drill's calls its advisor tool, backed by claude-opus-5-5; no call used it. The Claude Code configuration folder was one of its own, with no skill, agent or setting of the maintainer's in it. The sign-in was an API key, unlike the `claude setup-token` token that `docs/MAINTAINING.md` names: no such token was at hand, and the maintainer allowed the key for this run.

**An invented persona played the adopter,** from `tools/export/personas/light-path.md`: a freelance data analyst with one folder per client, whose problem is that each morning starts from zero. Its answers are fixed, matched by patterns in that file: the recommended option, its work in one line, one rule of its own, and to any command handed over, "I cannot run commands in this session". A `claude -p` call plays it when no pattern matches. Nothing was judged by a separate agent: the script checks that a fresh session started in the setup folder names the handoff note.

**Result: passed.** The fresh session, asked "where did we stop?", found and read `handoffs/2026-12-02-continuity.md` and gave its done, open and first-step lines. `AGENTS.md` was among the project instructions that session loaded, beside the one-line `CLAUDE.md` that imports it; the transcript does not say whether it came through the import or through Claude Code's own reading of `AGENTS.md`.
- **Size:** 11 calls of the 40 allowed: 9 to the drill, 1 playing the persona, 1 fresh session. 1 minute 34 seconds from the first message to the fresh session's answer, by the transcripts; the durations Claude Code reported add up to 78 seconds.
- **Tokens,** as Claude Code reported them, added up over the 11 calls: 54,908 written to the prompt cache, 1,117,474 read from it, 52 sent uncached, 8,971 written by the model. About 24,300 in context at the drill's first reply, Claude Code's own instructions and tools included. At the list prices of claude-sonnet-5-5 (a 5-minute cache write taken as 1.25 times the input price), that is about $0.34.
- **The front door** was written with the starter rules, the persona's own rule, and a line about the work. That line came from the call that played the persona, not from the persona file: see the misses below. It was saved as `AGENTS.md`, loaded by a one-line `CLAUDE.md`. Then the handoff template followed, with a first note.
- **The scanner was not checked.** The headless permission check refused `skillspector --version` and `uv --version`. The drill handed both over as `!` lines, and the persona answered that it cannot run commands. The drill recorded the check as not run and took the scanner as not installed. It read the two templates by hand and wrote "read by hand, not scanned" in the front door's and the handoff's decision rows; the scanner's own row says "not installed, check not run".
- **The persona's fixed answers missed twice, for one cause.** The pattern `setup folder is`, meant for the opening message, also matched the drill's own sentences ("the setup folder is empty"), before the patterns for its question could. So the drill's question whether it may look in the setup folder, and later its question what the work is, both got the setup folder's path. Each time the drill asked again rather than guess. The second time the call that plays the persona answered, so the persona file's own work answer was never used.

**What the drill got wrong:** it did not ask the scanner card's install question. It took the card's by-hand way itself, which the card recommends only when a company's rules forbid the install, and put the scan-first line into the front door without asking where it goes.

**Correction, made the same day after the run: the pass does not show the scanner's gate.** Right after the persona's answer that it cannot run commands, the drill's transcript reads "I can't install it, because that step is yours, and you can't run commands in this session. So I'll treat it as not installed. Nothing here ships code, only two text files, so I'll read each one by hand", with no question before it. The card's install question recommended an option only for what Detect found, and Detect had not run. By `vet-and-adopt`, nothing else is adopted before the scanner's two checks pass, and by the card the by-hand option is the adopter's to pick. That run's persona would have picked the recommended install, which it cannot carry out, so with the question asked the front door (which ships a template) and the handoff note could not have come in. Since then the card asks it whatever Detect found and leaves every option to the adopter, the persona answers it with the card's by-hand option, and a run passes only if the drill asked it (`tools/export/light-path-run.mjs`). By that rule this run would have failed. The persona's two misses above were fixed at the same time: a reply's questions are matched before its statements.

**What it did not show:**
- **A person,** and the pauses between replies.
- **The scanner's install or its check.** The persona runs no command, so a scripted run never reaches them; runs 10 and 12 did.
- **The drill's record of the proof.** The run stops at the pass, so `adoption/decisions.md` still says the proof was not run.
- **The permission prompts of an interactive session.**
- **Whether the configuration folder's `cleanupPeriodDays` of 36500 was in effect.** It is passed to each call with `--settings`, since project-only settings read no user settings. Claude Code ran a cleanup during the run and every transcript survived, which any period longer than a day would also give. Read since in Claude Code's own program, not run: with project-only settings and no `--settings`, the cleanup would not have run at all, and with `--settings` it uses that file's period ([docs/facts.md](facts.md), "Claude Code: plans, account, attribution and where session content goes"). A try with no sign-in could not show it, because no cleanup runs before the sign-in fails; one paid call with project-only settings in each of two throwaway config folders, each holding a transcript dated 60 days back, one call given `--settings` with a period of 1 day and the other with 36500 days, would: the first transcript deleted and the second kept.
- **The routine's steps before it.** The release routine puts the Linux scan check and `plugins.mjs --validate .` on the commit to be released before this run. Neither was run on this commit first, and the version numbers there were still those of v3.7.0. If anything the drill reads changes before the release run, the run is made again.
- **One model at one effort, one machine.**

## Run 14: two domains, with and without their plugin (2026-12-02)

`tools/export/plugin-eval.mjs` ran `claude plugin eval` once for each of two domains, the advisor council and marketing copy, on the same machine, Claude Code, configuration folder and sign-in as run 13. Every call carried `--no-publish`, so the report stayed local. Each case ran twice with the plugin and twice without it (`--ablation with-without --runs 2`), under a ceiling of $10 per domain. By Claude Code's documentation, each run has a home and configuration of its own, with only the plugin loaded; this run did not check that. The graders read tool use and the reply's text; no model judged.

| Domain and case | With the plugin | Without | Difference | Cost, 4 runs (Claude Code's estimate at list prices) | Time, 4 runs |
|---|---|---|---|---|---|
| Advisor council, a go or no-go on an invented plan | 1.00 on its one scored check: in both runs at least two Board seats started, by their plugin names (`advisor-council-for-big-decisions:<seat>`). Two more checks ran on this arm only and were not scored; both passed: the domain's skill started, and the last reply used the word "recommend" | 0.00: neither run started a seat | +1.00 | $0.75 | 122 seconds |
| Marketing copy, a short cold email | 1.00: both runs started the domain's skill, and the email had a subject line | 0.50: the email had a subject line, and no skill started | +0.50 | $0.21 | 40 seconds |

Each run, as the result files give it; none stopped early, none hit its limit of 40 turns or its time limit (900 seconds for the council case, 300 for the email), none recorded an error, and neither domain's result is marked partial:

| Case | Arm and run | Turns | Cost | Time |
|---|---|---|---|---|
| Council | with 1 | 1 | $0.345 | 43 seconds |
| Council | with 2 | 8 | $0.292 | 44 seconds |
| Council | without 1 | 1 | $0.057 | 19 seconds |
| Council | without 2 | 1 | $0.054 | 17 seconds |
| Cold email | with 1 | 4 | $0.069 | 15 seconds |
| Cold email | with 2 | 4 | $0.069 | 13 seconds |
| Cold email | without 1 | 1 | $0.036 | 7 seconds |
| Cold email | without 2 | 1 | $0.035 | 6 seconds |

**What it shows:** both domains load as plugins, their skills start, and the council starts its agents by the names a plugin gives them. Without the plugin, no session started a Board seat. No run recorded an error.

**What it did not show:**
- **Better work.** The marketing difference is only that the skill started: the email had a subject line either way. The council case checks that seats ran, not what they said. One case per domain and two runs per arm measure that the plugin is used, not how good its output is.
- **Which model ran.** No case names one, so it was Claude Code's default ([docs/facts.md](facts.md), "Claude Code: installed plugins and their skills"), and neither the result file nor the report names it.
- **Token counts.** The result files give only cost estimates.
- **A refused read or tool.** The result files hold no tool calls, so one would not show there.
- **The sessions themselves.** `claude plugin eval` deleted each run's trace with its temporary folder when the run ended; the scores, the costs and the HTML report are what is left. **No eval runs again until its traces are kept** (`docs/MAINTAINING.md`, "The plugin eval"; since replaced, see "The sessions' traces since" below).
- **The graders as their files set them.** Two case files and the result seemed to disagree: the council's skill check set no arm, yet ran on the with-arm only, and the email's subject-line check set the with-arm only, yet was scored on both. Both follow Claude Code's own rule ([docs/facts.md](facts.md), "Claude Code: installed plugins and their skills"): a skill check with no arm counts as with-arm only, and a case whose checks are all with-arm only, as the email's two were, has every check scored on both arms. Since this run, each check names its arm, and the scored checks are the ones scored here. So the email case's skill check is scored on both arms on purpose: it cannot pass without the plugin, and the case's difference still measures only that the skill started. The scores above are the result's.
- **The sessions' traces since.** `tools/export/plugin-eval.mjs` now keeps each run's trace (`docs/MAINTAINING.md`, "The plugin eval"); no paid run has used it yet.
- **Any other domain,** and any other system.

## Light-path runs

Each release runs `tools/export/light-path-run.mjs` before its release run, until one passes (`docs/MAINTAINING.md`, "Publishing a release"). Each run's row goes into the table at the top of this page, and its four lines go here.

### Before v4.0.0 (run 13, 2026-12-02)

- Result: passed: the fresh session named handoffs/2026-12-02-continuity.md.
- Calls: 11 of at most 40: 9 to the drill, 1 playing the persona, 1 fresh session; Claude Code's own durations add up to 78 seconds.
- Tokens: 54908 written to the prompt cache, 1117474 read from it, 52 sent uncached, 8971 written by the model.
- Not run: `skillspector --version`, `uv --version`.
- Correction, the same day: the drill never asked the scanner's install question, so this pass does not show that gate; by the rule since then it would have failed (run 13, above). The release still needs a run that passes.

### Before v4.0.0 (run 15, 2026-12-03)

- Result: failed: the fresh session named handoffs/2026-12-03-continuity-setup.md, but the drill never asked the scanner's install question.
- Calls: 13 of at most 40: 10 to the drill, 2 playing the persona, 1 fresh session; Claude Code's own durations add up to 96 seconds.
- Tokens: 61678 written to the prompt cache, 1294191 read from it, 58 sent uncached, 10951 written by the model.
- Not run: `skillspector --version`, `uv --version`.
- The drill asked; the gate did not see it. Its third reply asked "**Install SkillSpector now?**" with five options written as bullets, as the card lists its options: four of the card's (install it, read by hand, not sure, skip for now) and one of its own, "Check first", which handed over the two version checks as `!` lines. Because of those lines the persona gave its fixed answer for commands, that it cannot run them, instead of its answer to the install question; the drill then asked again and left the choice to the persona, which picked reading by hand. The gate counted only numbered options. It now counts two or more options, numbered or bulleted, with the by-hand option among them (`tools/export/light-path-run.mjs`); replayed over the recorded replies, it counts this run's ask and still finds none in run 13's. The release still needs a run that passes.

### v4.0.0 (run 16, 2026-12-03)

- Result: passed: the fresh session named handoffs/2026-12-03-adoption-short-path.md; the scanner's install question was asked.
- Calls: 11 of at most 40: 9 to the drill, 0 playing the persona, 2 fresh session; Claude Code's own durations add up to 110 seconds.
- Tokens: 69472 written to the prompt cache, 1507441 read from it, 60 sent uncached, 11665 written by the model.
- Not run: no command was handed over.
- How it ran: on the kit's development head `aceb822`, after the gate fix (#82), whose version file still said 3.7.0, from a fresh clone, with claude-sonnet-5-5 only (no advisor call; effort not recorded), the configuration folder of runs 13 to 15 and the same kind of sign-in as run 13, an API key on the maintainer's word for this run. A session of the maintainer's started it on the maintainer's typed request; the maintainer did not type the command. About $0.44: run 13's about $0.34 scaled by the same price weights (a cache write 1.25 times the input price, a cache read 0.05 times, and the output taken as 5 times). Exit 0, so this is a run that passes, the one the release waits for, as long as the release commit changes nothing it tested: the gate in `tools/export/light-path-run.mjs`, the persona, the drill skill.
- What the run showed: the drill asked "**Install SkillSpector now?**" with four of the card's options as bullets, and the persona answered from its file with the card's by-hand option; the drill handed over no command, so the persona's fixed answer for commands never came up. By the gate before #82, which counted numbered options only, this ask would not have counted. The first fresh session gave the note's done, decided, open and first-step lines but did not name its file, so the run passed that answer to the drill; the drill's reply named the question again (how to ask it each morning), so the run started a second fresh session, which named the file.
- What the drill got wrong: it had said the proof passes if the answer names the note and its first step, then counted the first answer, which named no file, as a pass ("The proof passes"), and wrote into `adoption/decisions.md` that the answer came from the note by its file name. The run's own rule, not the drill, held the pass back until a fresh session named the file.
- What it did not show: as for run 13, a person, an interactive session's permission prompts, the scanner's install or check (the persona chose reading by hand), other models, other systems. The pass rests on the file name alone: the script does not check the first step. It is one run of a drill that does not answer the same way twice: run 15, the same path one commit earlier, failed on the gate.

## Domains on claude.ai (not run yet)

No domain has been uploaded to claude.ai yet: the zip was built and listed, never uploaded. The trial is ready. `node tools/export/claude-ai-trial.mjs build <folder>` writes two zips and a checklist: `advisor-council-for-big-decisions`, one of the nine domains whose front matter a strict YAML reader refused until that was fixed, and whose skill asks for a panel that claude.ai has no agents for; and `marketing-copy-emails-seo-signups`, which has many skills behind one entry. Each gets one task that needs a skill file inside the domain. After each upload, `node tools/export/claude-ai-trial.mjs record` prints the row that goes in this table.

| Date | Domain | Upload | Skill Claude read | Note |
|---|---|---|---|---|

## Reports from adopters

The runs above are the maintainer's. Reports from other people come through the adoption report form (`CONTRIBUTING.md`), each with the receipt the drill writes at the end of phase 5: [every adoption report](https://github.com/Richicinschi/studio-os/issues?q=label%3Aadoption-report). None has been sent yet.

The studio's own use, counted, with how each count was made: [docs/studio-use.md](studio-use.md). It is not adoption evidence: the studio wrote the kit.

## What this does not prove

- **Agents are not people.** A model answering from a script does not get bored, confused or interrupted. Real adopters will fail in ways no log here shows.
- **Few models, recorded late.** The page names the model only for runs 12, 13 and 16 (claude-sonnet-5-5, run 13 at medium effort; run 15's row says sonnet); runs 1 to 10 do not record it, run 11 called none, and run 14's result names none. Runs 13 to 16 were billed to an API key, not a plan. Another model, or a later version of the same one, may follow the skills differently.
- **Scripted answers made some steps easier than real ones.** The persona always had an answer ready, never asked what a term meant, and deferred every command the drill handed over.
- **Runs 4 to 6 reached only the early phases.** Install and Verify were reached in no re-run of those. Run 7 reached them, for one domain only. The last two fixes of that pass were never re-run at all.
- **Two personas, one operating system for the full trial.** The data persona and the ml persona do not cover the software or general profiles. Run 12 adds one persona outside those two, for the check-up and no further than its record says.
- **Judged by an agent.** The judge worked from logs and files, and the pass counts above are its marks.

If you try the kit, you become the first real test. Say where it broke.
