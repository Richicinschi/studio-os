# audio-video-media

Use when the user brings a video, audio or recording, or asks to understand, clip, clean up, transcribe, subtitle or shrink one, to make a narrated, launch, AI-generated or story video, or to post media. Open this before replying, even to ask for the file or other details.

One domain of Studio OS as a Claude Code plugin: its entry skill, its skills and its agent, byte for byte as the kit ships them in `catalog/packs/audio-video-media/`. In a plugin every name starts with `audio-video-media:`.

## What it runs

It ships 4 scripts. None runs on its own: each runs when you or Claude start it, or, for a template, as part of your project once you copy it in. Claude's starts go through your Claude Code permission settings, as any other command does.

- `skills/audio-video-media/skills/judge-media-by-measurement/loudness-report.mjs`: Starts `ffmpeg` on the media file you name to measure its loudness; given a URL instead of a file, ffmpeg fetches it.
- Read and write local files only, with no network and no other program started: `skills/audio-video-media/skills/cut-spoken-recording/edit-list.mjs`, `skills/audio-video-media/skills/publish-ready-media/size-fit-ladder.mjs`, `skills/audio-video-media/skills/video-editor-bridge/safe-swap.mjs`.

## Scan

- **Last scan:** DO_NOT_INSTALL (risk 72/100), SkillSpector v2.13.6 with --no-llm, 2026-12-02; 5 findings, all read: 5 false positives ([triage](https://github.com/Richicinschi/studio-os/blob/main/tools/export/scan-triage.md#packaudio-video-media-do_not_install-72100-5-findings))

The scan was made on the kit's copy of this domain, and its findings are read in the [scan triage](https://github.com/Richicinschi/studio-os/blob/main/tools/export/scan-triage.md). Scan the copy you install as well, with the kit's `vet-and-adopt` skill, before you use it.

## Install

Install it as the domain card in the kit, `cards/pack-audio-video-media.md`, says. A plugin from a marketplace added from a folder loads from that folder at every session start, so the card has the kit's `tools/plugin-snapshot.mjs` write this plugin into a snapshot in your setup after your scan, only if its files are unchanged since a check made before the scan, and adds the marketplace `my-studio-os` from that snapshot, never from GitHub or from the kit folder itself, where a later `git pull` would change it unscanned. The card also has the check and the undo.

## Licence

- **Licence:** MIT, the kit's own [LICENSE](https://github.com/Richicinschi/studio-os/blob/main/LICENSE)
