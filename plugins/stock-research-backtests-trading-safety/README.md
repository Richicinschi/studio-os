# stock-research-backtests-trading-safety

Use when the user researches a company or stock, values it, asks if a trading result is skill or luck, backtests a rule, paper trades, sets trading limits, finds market data, asks what markets say about an event, or tracks spending.

One domain of Studio OS as a Claude Code plugin: its entry skill and its skills, byte for byte as the kit ships them in `catalog/packs/stock-research-backtests-trading-safety/`. In a plugin every name starts with `stock-research-backtests-trading-safety:`.

## What it runs

It ships 3 scripts. None runs on its own: each runs when you or Claude start it, or, for a template, as part of your project once you copy it in. Claude's starts go through your Claude Code permission settings, as any other command does.

- Read and write local files only, with no network and no other program started: `skills/stock-research-backtests-trading-safety/skills/is-it-edge-or-luck/bootstrap_check.py`, `skills/stock-research-backtests-trading-safety/skills/personal-budget-and-bookkeeping/summarise_spending.py`, `skills/stock-research-backtests-trading-safety/skills/valuation-models/dcf_grid.py`.

## Scan

- **Last scan:** DO_NOT_INSTALL (risk 57/100), SkillSpector v2.13.6 with --no-llm, 2026-11-26; 3 findings, all read: 3 false positives ([triage](https://github.com/Richicinschi/studio-os/blob/main/tools/export/scan-triage.md#packstock-research-backtests-trading-safety-do_not_install-57100-3-findings))

The scan was made on the kit's copy of this domain, and its findings are read in the [scan triage](https://github.com/Richicinschi/studio-os/blob/main/tools/export/scan-triage.md). Scan the copy you install as well, with the kit's `vet-and-adopt` skill, before you use it.

## Install

Install it as the domain card in the kit, `cards/pack-stock-research-backtests-trading-safety.md`, says. A plugin from a marketplace added from a folder loads from that folder at every session start, so the card has the kit's `tools/plugin-snapshot.mjs` write this plugin into a snapshot in your setup after your scan, only if its files are unchanged since a check made before the scan, and adds the marketplace `my-studio-os` from that snapshot, never from GitHub or from the kit folder itself, where a later `git pull` would change it unscanned. The card also has the check and the undo.

## Licence

- **Licence:** MIT, the kit's own [LICENSE](https://github.com/Richicinschi/studio-os/blob/main/LICENSE)
