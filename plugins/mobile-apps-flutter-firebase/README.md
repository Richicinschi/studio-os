# mobile-apps-flutter-firebase

Use when the user builds a Flutter app or uses Firebase: screens and layouts, tests, JSON, routing, translations, sign-in, databases, remote settings, crash reports, hosting and security rules.

One domain of Studio OS as a Claude Code plugin: its entry skill and its skills, byte for byte as the kit ships them in `catalog/packs/mobile-apps-flutter-firebase/`. In a plugin every name starts with `mobile-apps-flutter-firebase:`.

## What it runs

It ships 4 scripts. None runs on its own: each runs when you or Claude start it, or, for a template, as part of your project once you copy it in. Claude's starts go through your Claude Code permission settings, as any other command does.

- `skills/mobile-apps-flutter-firebase/skills/using-firebase/assets/rules.test.template.mjs`: A test template: once you copy it into a project and install the two packages it names from the npm registry, it runs against the local Firebase emulator, which downloads its own files from Google the first time.
- `skills/mobile-apps-flutter-firebase/skills/using-firebase/scripts/fbtool.sh`: Runs the Firebase CLI, pinned as `npx firebase-tools@15.36.0` (npx downloads it from the npm registry the first time), and `gcloud`, against the project `firebase use` has active in the folder it runs in: they read and change that project, and some commands deploy, or export and import its data. `init` also lists your account's projects, the emulators download their own files from Google the first time, and its one `curl` call checks the local Firestore emulator.
- `skills/mobile-apps-flutter-firebase/skills/using-firebase/scripts/test_fbtool.sh`: A test of `fbtool.sh`: it puts stand-in programs in place of `npx` and `gcloud`, so nothing real is called, except `fbtool.sh`'s one `curl` check of the local emulator address 127.0.0.1:8080.
- Read and write local files only, with no network and no other program started: `skills/mobile-apps-flutter-firebase/skills/using-firebase/scripts/new_python_functions.py`.

## Scan

- **Last scan:** DO_NOT_INSTALL (risk 94/100), SkillSpector v2.13.6 with --no-llm, 2026-11-26; 47 findings, all read: 38 false positives, 9 by design ([triage](https://github.com/Richicinschi/studio-os/blob/main/tools/export/scan-triage.md#packmobile-apps-flutter-firebase-do_not_install-94100-47-findings))

The scan was made on the kit's copy of this domain, and its findings are read in the [scan triage](https://github.com/Richicinschi/studio-os/blob/main/tools/export/scan-triage.md). Scan the copy you install as well, with the kit's `vet-and-adopt` skill, before you use it.

## Install

Install it as the domain card in the kit, `cards/pack-mobile-apps-flutter-firebase.md`, says. A plugin from a marketplace added from a folder loads from that folder at every session start, so the card has the kit's `tools/plugin-snapshot.mjs` write this plugin into a snapshot in your setup after your scan, only if its files are unchanged since a check made before the scan, and adds the marketplace `my-studio-os` from that snapshot, never from GitHub or from the kit folder itself, where a later `git pull` would change it unscanned. The card also has the check and the undo.

## Licence

- **Licence:** MIT, the kit's own [LICENSE](https://github.com/Richicinschi/studio-os/blob/main/LICENSE)
