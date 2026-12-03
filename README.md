<p align="center">
  <img src="docs/banner.png" alt="Studio OS: adopt a tested way of working with Claude, piece by piece" width="100%">
</p>

<p align="center">
  <a href="START-HERE.md"><b>Start here</b></a>
  &nbsp;·&nbsp; <a href="PRINCIPLES.md">Principles</a>
  &nbsp;·&nbsp; <a href="catalog/FEATURES.md">Feature menu</a>
  &nbsp;·&nbsp; <a href="modules/">Modules</a>
</p>

<p align="center">
  <a href="https://github.com/Richicinschi/studio-os/actions/workflows/test.yml"><img src="https://github.com/Richicinschi/studio-os/actions/workflows/test.yml/badge.svg" alt="tests"></a>
</p>

<br>

**sOS** (Studio OS) is an adoption kit for Claude Code: how one solo studio works with Claude, written down so you can take the parts that fit your own work.

It is a protocol, not a collection to copy and not an installer. Your own Claude looks at your setup read-only, fits a menu to your work, installs each item only on your yes, and then proves it worked: a fresh session answers "where did we stop?" from your files. To see that proof first, take the short path, "Start with continuity": the scanner, a front door and a handoff note, in one sitting.

| Way in | Say | First result |
|---|---|---|
| **Context check-up**, if you are new to this | "Start with a context check-up" | What Claude is told, gathered from the places you allow into one front door (the file Claude reads first), with the contradictions settled on your yes |
| **The short path**, if you want one result today | "Start with continuity" | A fresh session answers "where did we stop?" from your files |
| **Guided adoption**, if you want the whole way of working | "Start the adoption" | Your first wave, chosen, installed and proved |
| **Compare and take the gaps**, if you already built a setup | "Compare my setup with the kit" | Same, partly or missing for each practice; you take only the gaps |
| **One item** | `adopt <item>` | It is scanned, and you are walked through its card |

You say these sentences in Claude Code, opened in the kit folder ([START-HERE.md](START-HERE.md) shows how, step by step). Claude Code is Claude in a terminal, a window on your computer where you type commands; the free claude.ai plan does not include it ([docs/facts.md](docs/facts.md), "Claude Code: plans, account, attribution and where session content goes"). Only a web chat? Start at [If you only use claude.ai](START-HERE.md#if-you-only-use-claudeai): nothing to install.

| Phase | What happens |
|---|---|
| **Audit** | On your yes, a script from the kit looks at your setup, read-only, and prints names only, never values. It never opens secrets or data files. |
| **Decide** | A few questions, one at a time, then a menu: each item with its value for your work and its cost in context. |
| **Spec and plan** | What you chose, written down, with a first wave of at most about 8 items. |
| **Install** | The first wave, item by item: scanned, applied on your yes, checked. |
| **Verify** | Proof: a fresh session answers "where did we stop?" from your files. |

Every phase writes to an `adoption/` folder in your setup, so you can stop and pick up any time. Later updates ask only about what changed. The full picture: [docs/adoption-sequence.svg](docs/adoption-sequence.svg).

## Ways in

- **Context check-up:** say "Start with a context check-up". Claude asks whether a company or a school has rules for your files, what you do and what goes wrong, lists by name the places that tell it what to do, reads the ones you say yes to, shows you what disagrees, and leaves one front door, proved in a fresh session. Nothing of yours changes without your yes to that change. It includes the scanner, as every install does.
- **The short path:** say "Start with continuity". The scanner, then two items, a front-door file every session reads first and a handoff note written at the end of one, then the fresh-session proof. One trial took 7 minutes to the proof, measured, with an agent answering at once; to read each reply and approve or run the short checks it asks for (six in the trial), plan about 20 minutes (an estimate), and more if the scanner is not installed yet ([docs/trials.md](docs/trials.md), run 10). The guided adoption stays open for later and keeps what you decided.
- **Guided adoption:** say "Start the adoption". Deciding takes about an hour (an estimate), then the first wave is installed and proved in the same sitting or the next.
- **Compare and take the gaps:** say "Compare my setup with the kit". On your yes, a script from the kit reads your setup, opens no secret or data file, and prints names, descriptions and headings; Claude writes same, partly or missing for each practice, with what showed it. You pick the gaps you want, none is a good answer, and nothing else is installed but the scanner, which every install needs.
- **One item:** name it, and the kit's `vet-and-adopt` scans it and walks you through its card.

## Why

- **Work survives the night.** Memory, handoff notes and one front-door file, so a new session starts where the last one stopped.
- **Plans come before code.** A spec, a plan, then the work, and a check before anything is called done.
- **Nothing runs unscanned.** Every outside skill, plugin or hook gets a security scan before it is installed.
- **Agents check each other.** Reviewers, and a council for the decisions that matter.

## Who it is for

Beginners first: people who use Claude in a web chat, or copy text back and forth between a chat and their editor, for work and for the rest of life. People who already use Claude Code, too. They keep losing time to the same things:

- every new day, or new chat, starts from zero;
- long chats get slow and forgetful, and the model choice is a guess;
- a skill from the internet might not be safe;
- Claude runs git with nothing to stop a mistake.

It fits software, data and machine-learning work as well, and leaves out what does not fit yours. The web chat is the first rung, not the whole kit: the full kit needs Claude Code; part of it carries over to claude.ai, and to other agent tools that read the same files ([docs/other-tools.md](docs/other-tools.md)). What Claude Code already does on its own, and what the kit adds: [docs/compared.md](docs/compared.md).

## What the protocol can install

Practices (written habits, and the small files and hooks that keep them), core skills, agents, and domains (packs of skills for one kind of job). The [feature menu](catalog/FEATURES.md) lists them with their cost in context.

Each domain also comes as a Claude Code plugin, from your own kit folder: its domain card has `tools/plugin-snapshot.mjs` write it into a snapshot in your setup, a marketplace of its own, after your scan, only if its files are unchanged since a check made before your scan. Never add the kit folder or GitHub as a marketplace: a plugin from a folder loads from it at every session start, so the next pull would change it unscanned.

## Quick start

```bash
cd "$HOME"
git clone https://github.com/Richicinschi/studio-os.git
mkdir "$HOME/claude-setup"
cd "$HOME/studio-os"
claude --add-dir "$HOME/claude-setup"
```

These lines work in bash, zsh and PowerShell, not in Windows' `cmd.exe`.

Optional, after the clone: [Check that your copy is the release](START-HERE.md#check-that-your-copy-is-the-release).

Then say **"Start with a context check-up"** if you are new to this, **"Start with continuity"** for the short path, **"Start the adoption"** for the guided adoption, or **"Compare my setup with the kit"** if you already built a setup. To see one first: [a whole adoption, turn by turn](examples/adoption-run-7.md), from a trial run with a scripted persona. Installing Claude Code and git, and where your setup can live: [START-HERE.md](START-HERE.md).

## What is inside

| Where | What |
|---|---|
| [START-HERE.md](START-HERE.md) | Setup, the first session, and the words the kit uses |
| [PRINCIPLES.md](PRINCIPLES.md) | Why the studio works this way, and what ignoring each principle cost |
| [modules/](modules/) | Twelve practice areas, from continuity to experiments |
| [cards/](cards/) | One page per item: how it is detected, asked, installed, checked and undone |
| [catalog/](catalog/) | The [feature menu](catalog/FEATURES.md), and the skills and agents the kit ships |
| [examples/](examples/) | Stories from the studio, with the names taken out |
| [templates/](templates/) | Blank files to start from |
| [ADOPT.md](ADOPT.md) | The protocol your Claude follows during the adoption |
| [docs/trials.md](docs/trials.md) | How the adoption was tested, by invented personas rather than real adopters, and what that does not prove |
| [docs/compared.md](docs/compared.md) | What Claude Code does on its own, and what the kit adds |
| [docs/other-tools.md](docs/other-tools.md) | Which parts of your setup other agent tools read too, and what that means for the kit's hooks |
| [CHANGELOG.md](CHANGELOG.md) | What each release added, changed and removed |

## Problems and changes

A bug or a step that confused you: open an issue ([CONTRIBUTING.md](CONTRIBUTING.md)). A security problem: report it privately ([SECURITY.md](SECURITY.md)).

## Licence

MIT, see [LICENSE](LICENSE). The third-party skills in `catalog/skills/`, and the parts of a domain that its credit file names, keep their own licences ([notices](docs/THIRD_PARTY_NOTICES.md)). Maintainers: [docs/MAINTAINING.md](docs/MAINTAINING.md).
