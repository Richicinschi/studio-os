# web-search-and-scraping-into-files

Use when the user wants data, prices or text pulled from web pages, wants to search the web for a list of businesses or results and save them to a file or spreadsheet, or asks whether a site may be scraped.

One domain of Studio OS as a Claude Code plugin: its entry skill and its skills, byte for byte as the kit ships them in `catalog/packs/web-search-and-scraping-into-files/`. In a plugin every name starts with `web-search-and-scraping-into-files:`.

## What it runs

It ships 1 script. It does not run on its own: it runs when you or Claude start it, or, for a template, as part of your project once you copy it in. Claude's starts go through your Claude Code permission settings, as any other command does.

- `skills/web-search-and-scraping-into-files/skills/web-scrape-and-search-api/robots_check.py`: With `--site`, downloads the site's robots.txt once (one GET, plus any redirect the site answers with; its User-Agent is the `--agent` name, by default research-fetcher) and prints ALLOW or DENY for each address; with `--file`, it reads a saved copy and uses no network.

## Scan

- **Last scan:** CAUTION (risk 32/100), SkillSpector v2.13.6 with --no-llm, 2026-11-26; 2 findings, all read: 1 false positive, 1 by design ([triage](https://github.com/Richicinschi/studio-os/blob/main/tools/export/scan-triage.md#packweb-search-and-scraping-into-files-caution-32100-2-findings))

The scan was made on the kit's copy of this domain, and its findings are read in the [scan triage](https://github.com/Richicinschi/studio-os/blob/main/tools/export/scan-triage.md). Scan the copy you install as well, with the kit's `vet-and-adopt` skill, before you use it.

## Install

Install it as the domain card in the kit, `cards/pack-web-search-and-scraping-into-files.md`, says. A plugin from a marketplace added from a folder loads from that folder at every session start, so the card has the kit's `tools/plugin-snapshot.mjs` write this plugin into a snapshot in your setup after your scan, only if its files are unchanged since a check made before the scan, and adds the marketplace `my-studio-os` from that snapshot, never from GitHub or from the kit folder itself, where a later `git pull` would change it unscanned. The card also has the check and the undo.

## Licence

- **Licence:** MIT, the kit's own [LICENSE](https://github.com/Richicinschi/studio-os/blob/main/LICENSE)
