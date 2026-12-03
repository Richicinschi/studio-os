# phone-app-testing-release-and-agents

Use when the user tries an app on a phone or emulator, checks a screen or an APK build, prepares a store release, reads crash reports, adds animation or widgets, lets an AI agent use a phone, or changes phone settings with adb.

One domain of Studio OS as a Claude Code plugin: its entry skill and its skills, byte for byte as the kit ships them in `catalog/packs/phone-app-testing-release-and-agents/`. In a plugin every name starts with `phone-app-testing-release-and-agents:`.

## What it runs

It ships no scripts: its skills are text Claude reads. A command they lead Claude to run goes through your Claude Code permission settings, as any other command does.

## Scan

- **Last scan:** SAFE (risk 18/100), SkillSpector v2.13.6 with --no-llm, 2026-11-26; 3 findings, all read: 3 false positives ([triage](https://github.com/Richicinschi/studio-os/blob/main/tools/export/scan-triage.md#packphone-app-testing-release-and-agents-safe-18100-3-findings))

The scan was made on the kit's copy of this domain, and its findings are read in the [scan triage](https://github.com/Richicinschi/studio-os/blob/main/tools/export/scan-triage.md). Scan the copy you install as well, with the kit's `vet-and-adopt` skill, before you use it.

## Install

Install it as the domain card in the kit, `cards/pack-phone-app-testing-release-and-agents.md`, says. A plugin from a marketplace added from a folder loads from that folder at every session start, so the card has the kit's `tools/plugin-snapshot.mjs` write this plugin into a snapshot in your setup after your scan, only if its files are unchanged since a check made before the scan, and adds the marketplace `my-studio-os` from that snapshot, never from GitHub or from the kit folder itself, where a later `git pull` would change it unscanned. The card also has the check and the undo.

## Licence

- **Licence:** MIT, the kit's own [LICENSE](https://github.com/Richicinschi/studio-os/blob/main/LICENSE)
