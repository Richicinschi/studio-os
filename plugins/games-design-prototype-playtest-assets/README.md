# games-design-prototype-playtest-assets

Use when the user is making a game in any engine: designing the idea, building a first playable, testing it by playing, making art, laying out screens, balancing numbers, porting their own game, or setting up a game folder.

One domain of Studio OS as a Claude Code plugin: its entry skill and its skills, byte for byte as the kit ships them in `catalog/packs/games-design-prototype-playtest-assets/`. In a plugin every name starts with `games-design-prototype-playtest-assets:`.

## What it runs

It ships 2 scripts. None runs on its own: each runs when you or Claude start it, or, for a template, as part of your project once you copy it in. Claude's starts go through your Claude Code permission settings, as any other command does.

- `skills/games-design-prototype-playtest-assets/skills/game-art-pipeline/check_art.py`: Checks the PNG files you name for edge and size problems, with the Pillow package, which you install yourself; it uses no network and starts no program.
- Read and write local files only, with no network and no other program started: `skills/games-design-prototype-playtest-assets/skills/game-balance-and-economy/balance_sim.py`.

## Scan

- **Last scan:** DO_NOT_INSTALL (risk 70/100), SkillSpector v2.13.6 with --no-llm, 2026-11-26; 4 findings, all read: 3 false positives, 1 by design ([triage](https://github.com/Richicinschi/studio-os/blob/main/tools/export/scan-triage.md#packgames-design-prototype-playtest-assets-do_not_install-70100-4-findings))

The scan was made on the kit's copy of this domain, and its findings are read in the [scan triage](https://github.com/Richicinschi/studio-os/blob/main/tools/export/scan-triage.md). Scan the copy you install as well, with the kit's `vet-and-adopt` skill, before you use it.

## Install

Install it as the domain card in the kit, `cards/pack-games-design-prototype-playtest-assets.md`, says. A plugin from a marketplace added from a folder loads from that folder at every session start, so the card has the kit's `tools/plugin-snapshot.mjs` write this plugin into a snapshot in your setup after your scan, only if its files are unchanged since a check made before the scan, and adds the marketplace `my-studio-os` from that snapshot, never from GitHub or from the kit folder itself, where a later `git pull` would change it unscanned. The card also has the check and the undo.

## Licence

- **Licence:** MIT, the kit's own [LICENSE](https://github.com/Richicinschi/studio-os/blob/main/LICENSE)
