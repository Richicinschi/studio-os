# app-legal-privacy-terms-store-review

Use when the user needs a privacy policy or terms of service for an app drafted or reviewed, or a legal check before Apple or Google store submission. An automated review, not legal advice: a lawyer signs off.

One domain of Studio OS as a Claude Code plugin: its entry skill, its skills and its stub, byte for byte as the kit ships them in `catalog/packs/app-legal-privacy-terms-store-review/`. In a plugin every name starts with `app-legal-privacy-terms-store-review:`.

## What it runs

It ships 6 scripts. None runs on its own: each runs when you or Claude start it, or, for a template, as part of your project once you copy it in. Claude's starts go through your Claude Code permission settings, as any other command does.

- `skills/app-legal-privacy-terms-store-review/skills/legal-data-surface-scan/scripts/run_exodus.mjs`: Starts Docker to run a pinned exodus-standalone image on an Android app file you name; Docker downloads that image from Docker Hub the first time, and on each run the scanner inside downloads Exodus Privacy's list of trackers from reports.exodus-privacy.eu.org. The app file is mounted read-only into the container and is not uploaded.
- `skills/app-legal-privacy-terms-store-review/skills/legal-data-surface-scan/scripts/run_mobsf.mjs`: Uploads the app file you name to a MobSF server and fetches its report, with the key in `MOBSF_API_KEY`. The server is the one at `MOBSF_URL`, by default `http://localhost:8000`, a container you start on your own machine; pointed at another address, the app file goes there. Whether MobSF itself looks anything up online during a scan is up to its own settings.
- `skills/app-legal-privacy-terms-store-review/skills/legal-data-surface-scan/scripts/scan_pubspec.mjs`: Reads your Flutter project's `pubspec.lock` and prints, from a table inside the script, which data each known package sends off the device; it uses no network and starts no program.
- Read and write local files only, with no network and no other program started: `skills/app-legal-privacy-terms-store-review/skills/legal-data-surface-scan/scripts/scan_android_manifest.mjs`, `skills/app-legal-privacy-terms-store-review/skills/legal-data-surface-scan/scripts/scan_ios_privacy.mjs`, `skills/app-legal-privacy-terms-store-review/skills/legal-play-gate/scripts/emit_play_csv.mjs`.

## Scan

- **Last scan:** DO_NOT_INSTALL (risk 83/100), SkillSpector v2.13.6 with --no-llm, 2026-11-26; 38 findings, all read: 37 false positives, 1 by design ([triage](https://github.com/Richicinschi/studio-os/blob/main/tools/export/scan-triage.md#packapp-legal-privacy-terms-store-review-do_not_install-83100-38-findings))

The scan was made on the kit's copy of this domain, and its findings are read in the [scan triage](https://github.com/Richicinschi/studio-os/blob/main/tools/export/scan-triage.md). Scan the copy you install as well, with the kit's `vet-and-adopt` skill, before you use it.

## Install

Install it as the domain card in the kit, `cards/pack-app-legal-privacy-terms-store-review.md`, says. A plugin from a marketplace added from a folder loads from that folder at every session start, so the card has the kit's `tools/plugin-snapshot.mjs` write this plugin into a snapshot in your setup after your scan, only if its files are unchanged since a check made before the scan, and adds the marketplace `my-studio-os` from that snapshot, never from GitHub or from the kit folder itself, where a later `git pull` would change it unscanned. The card also has the check and the undo.

## Licence

- **Licence:** The studio's text is MIT, the kit's own [LICENSE](https://github.com/Richicinschi/studio-os/blob/main/LICENSE); the credited parts keep their own licences (MIT), listed in [ATTRIBUTION.md](skills/app-legal-privacy-terms-store-review/skills/legal-guardrails/ATTRIBUTION.md).
