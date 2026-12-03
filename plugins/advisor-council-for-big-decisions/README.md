# advisor-council-for-big-decisions

Use when the user faces a real fork and wants a panel of different viewpoints: founder, skeptic, designer, architect, counsel, treasurer, user advocate and operator, with one synthesised answer.

One domain of Studio OS as a Claude Code plugin: its entry skill, its skills, its stub and its agents, byte for byte as the kit ships them in `catalog/packs/advisor-council-for-big-decisions/`. In a plugin every name starts with `advisor-council-for-big-decisions:`.

## What it runs

It ships no scripts: its skills are text Claude reads. A command they lead Claude to run goes through your Claude Code permission settings, as any other command does.

## Scan

- **Last scan:** SAFE (risk 0/100), SkillSpector v2.13.6 with --no-llm, 2026-12-02

The scan was made on the kit's copy of this domain, and its findings are read in the [scan triage](https://github.com/Richicinschi/studio-os/blob/main/tools/export/scan-triage.md). Scan the copy you install as well, with the kit's `vet-and-adopt` skill, before you use it.

## Install

Install it as the domain card in the kit, `cards/pack-advisor-council-for-big-decisions.md`, says. A plugin from a marketplace added from a folder loads from that folder at every session start, so the card has the kit's `tools/plugin-snapshot.mjs` write this plugin into a snapshot in your setup after your scan, only if its files are unchanged since a check made before the scan, and adds the marketplace `my-studio-os` from that snapshot, never from GitHub or from the kit folder itself, where a later `git pull` would change it unscanned. The card also has the check and the undo.

## Licence

- **Licence:** MIT, the kit's own [LICENSE](https://github.com/Richicinschi/studio-os/blob/main/LICENSE)
