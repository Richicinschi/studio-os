---
id: pack-audio-video-media
module: domains
checked: 2026-11-09
tokens:
  light: 69
  standard: 69
  full: 125
---

# Domain: audio, video and media

## Why

- **The problem:** a video or a recording is slow to understand and slow to fix by hand: you scrub through it for the one moment, cut the silences one by one, and discover after posting that the loudness or the file size was wrong.
- **The reason:** this pack gives Claude thirteen jobs for media, each as a short, tested procedure: understand a video, clip it into shorts, clean up a spoken recording, transcribe, subtitle, check audio and video by numbers, get media ready to post, and make narrated, motion or AI-generated video. One reviewer agent judges a render from extracted frames and measured readings.
- **The cost of skipping it:** each media task starts from a blank prompt, and the result is judged by impression instead of measurement.
- **The principle:** [evidence before claims](../PRINCIPLES.md#evidence-before-claims). The pack's skills measure the file (loudness, peaks, cuts, size) before they call it done, and ask for approval before anything paid or public.

## Detect

Read-only: presence and versions, never the media itself. Tools some of the skills use, printed as found or not found:

- `ffmpeg -version 2>/dev/null | head -1`, and the same for `ffprobe`, `yt-dlp` and `gifsicle`.
- The pack, at project and user level: `ls -d .claude/skills/audio-video-media "${CLAUDE_CONFIG_DIR:-$HOME/.claude}"/skills/audio-video-media 2>/dev/null`.
- Another skill that already handles video or audio, from its front matter only:
  `for f in .claude/skills/*/SKILL.md "${CLAUDE_CONFIG_DIR:-$HOME/.claude}"/skills/*/SKILL.md; do [ -f "$f" ] && sed -n '2,/^---$/p' "$f" | grep -qiE 'video|audio|podcast|transcri|subtitle' && echo "$f"; done`
- A skill of the same name from a plugin enabled here: run from the project folder, `claude plugin list --json | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{let l;try{l=JSON.parse(s)}catch{}if(!Array.isArray(l))return console.log("plugin check could not run");for(const p of l){const r=p.readFromFolder||p.installPath,f=r&&require("path").join(r,process.argv[1]);if(p.enabled&&f&&require("fs").existsSync(f))console.log(p.id,f)}})' skills/audio-video-media/SKILL.md` prints the plugin's id and the path of each copy, and nothing else. `claude plugin list` reports which plugins are enabled for the current folder and the folder each one loads from, so a disabled plugin, a plugin installed for another repository and an old version left after an update do not count. When it prints `plugin check could not run` or an error such as `claude: command not found`, Detect says the plugin check could not run, and the item gets no plugin mark ([docs/facts.md](../docs/facts.md), "Claude Code: installed plugins and their skills").

The menu marks the domain **have** when the pack's folder exists; **partly** when another skill already handles media and the pack is absent; and **not yet** otherwise. When nothing marks it **have** and that plugin line prints a copy, the menu says **a plugin provides one** instead of **not yet**, or **partly (a plugin provides one)** instead of **partly**, so what is missing stays in view, and it does not offer the kit's copy as a second.

## Ask

1. **"Do you work with video or audio?"**
   - Yes: take the pack. Recommended when `adoption/spec.md` names videos, recordings, podcasts, courses or social posts as part of your work.
   - No: skip it. Recommended otherwise.
   - Not sure: skip it for now; it comes back in update mode.
   - Default when skipped: not taken.
2. **"Where?"** (only on a yes)
   - This project only. Recommended when the media belongs to one project.
   - Every project, in your user folder. Recommended when you handle media in several.
   - Not sure: this project only.
   - Default when skipped: this project only.
3. **"Take the reviewer agent?"** (only on a yes; Claude Code only)
   - Yes: `media-critic`, which reviews a rendered video or audio file from frames and measurements: about 56 tokens every session (estimate). Recommended when you publish what you make.
   - No. Recommended when you only analyse recordings.
   - Not sure: yes.
   - Default when skipped: no.

## Needs

- What each skill needs, as the entry's table lists it: `ffmpeg` for eight of the thirteen. Beyond it, clipping shorts takes `yt-dlp` (optional, for fetching a video that is yours), transcribing a speech-to-text tool, a narrated video a text-to-speech tool, getting media ready to post a GIF optimiser such as `gifsicle` (optional), a motion video a browser, an AI-generated video a generation service, and working inside a video editor a connection to that editor. Editing a video well and turning a story into a short film need none. Each skill that needs a tool carries a "Without local tools" section for claude.ai, so a missing tool narrows what Claude does and stops nothing.
- `node` for the four scripts the pack ships, one in each of four skills: `edit-list.mjs` (`cut-spoken-recording`, proposes cuts from word timings and never touches media), `loudness-report.mjs` (`judge-media-by-measurement`, measures loudness with `ffmpeg`), `size-fit-ladder.mjs` (`publish-ready-media`, prints the steps for shrinking a GIF) and `safe-swap.mjs` (`video-editor-bridge`, replaces a project file after a numbered backup, and only reports what it would do unless given `--apply`).
- SkillSpector for the scan, row 1 of your plan ([SkillSpector](skillspector.md)).

## Steps

1. **Claude:** runs `vet-and-adopt` on `catalog/packs/audio-video-media/`: scans it with SkillSpector (`skillspector scan catalog/packs/audio-video-media --no-llm`), triages the findings, and recommends the decision. Most skills run commands on your computer (`ffmpeg`, four Node scripts, a browser for the motion-video skill, an optional download); `vet-and-adopt` reads those lines with you.
2. **Claude:** copies the entry `SKILL.md` and the `skills/` folder to `<where>/skills/audio-video-media/`, and, on a yes to question 3, `agents/media-critic.md` to `<where>/agents/`. It shows the list first and saves on your yes.
3. **you:** install `ffmpeg` if Detect did not find it. A command that installs software is handed to you to type; Claude does not run it.
4. **Claude:** records the decision, the scope, the tools found and the undo in `adoption/decisions.md`.

**Or as a Claude Code plugin**, in place of step 2. The plugin is the whole domain as it is: ADOPT, never ADAPT, with its one agent, about 125 tokens every session (estimate: the entry's and the agent's description; names are not counted, and plugin step 3's `claude plugin details` gives Claude Code's own figure), for every project (`--scope user`), whatever you answered to "Where?". In a plugin every name starts with `audio-video-media:`. If this domain is already in your skills folder as a copy, take the copy out first (its Undo): both would load, under two names. A plugin from a folder loads from that folder at every session start, so it is installed from a snapshot in your setup holding the files checked before your scan, never from the kit folder itself, where a later `git pull` would change it unscanned.

1. **Claude:** before the scan in step 1, runs `claude plugin marketplace list --json`: a `my-studio-os` whose `path` is not `<setup>/adoption/plugins` stops the route here (uninstall each `<name>@my-studio-os` that `claude plugin list --json` shows, then `claude plugin marketplace remove my-studio-os`). Then `node tools/plugin-snapshot.mjs . <setup> audio-video-media`, shown to you: it checks the kit's plugin file by file against the pack (the entry with its skills and 1 agent), refuses any other file and any `plugin.json` key that could load more, and prints a hash.
2. **Claude:** after step 1, on your yes, runs it again with `--yes --expect <that hash>`: it writes the snapshot only if the files are still those it checked before your scan. A refusal or an error stops the route, with nothing installed.
3. **Claude:** runs `claude plugin marketplace add <setup>/adoption/plugins` if it is not there yet, `claude plugin install audio-video-media@my-studio-os --scope user` on your yes, and `claude plugin details audio-video-media@my-studio-os`, shown to you: 1 skill (the entry) and 1 agent, no hooks, no MCP servers, no LSP servers. Anything else stops the route.
4. **Claude:** runs `claude plugin list --json > <setup>/adoption/plugins/list.json` in the setup, adds the row to `adoption/decisions.md` and records it: `node tools/installed.mjs record <setup> pack-audio-video-media ADOPT --plugin audio-video-media@my-studio-os --plugin-version <its version in list.json> --scope user`; then `node tools/installed.mjs check <setup> pack-audio-video-media --plugins-json <setup>/adoption/plugins/list.json`: anything but "it loads from its snapshot folder" stops the route, through the Undo. The plugin loads in a new session, or after `/reload-plugins`.

**If a first install stops after plugin step 2, before step 4's record** (an update stops through the Undo): Claude runs `claude plugin uninstall audio-video-media@my-studio-os --scope user --keep-data` if it was installed, then `node tools/plugin-snapshot.mjs --remove <setup> audio-video-media --yes`, and adds a row to `adoption/decisions.md` saying why.

**To update the plugin:** `git pull` in the kit folder first, then plugin step 1, step 1 (a new scan) and plugin step 2; then `claude plugin marketplace update my-studio-os` and plugin steps 3 (from `claude plugin details`) and 4 again.

## Check

1. The files exist at the paths you chose.

   Without Claude, on either route, a copy or the plugin, the entry's `name:` and `description:` lines:

   ```check
   run: grep -cE '^(name: audio-video-media[[:space:]]*|description: .+)$' "$(entry audio-video-media/SKILL.md skills/audio-video-media/SKILL.md)"
   expect: 2
   ```

2. **you:** in a new session, give Claude a short video of your own and say "what is in this video?". Expected: Claude reads the entry, picks the skill for understanding a video, says which tool it needs, and answers from the file.
3. On claude.ai, upload the pack's zip first ([START-HERE](../START-HERE.md), "If you only use claude.ai"); the same question works without `ffmpeg`, with the limits the skill states.
4. If Claude answers without reading the pack's entry, the item is not done: the plan row stays unticked, and the folder name is the first thing to look at.
- **As a plugin:** plugin step 4's list and check, with the same answer; the rest of the Check is the same.

## Undo

- **Claude:** deletes the `audio-video-media` folder from `skills/`, and `media-critic.md` from `agents/` if it was copied.
- **you:** remove the zip from claude.ai's skill settings.
- **Claude:** adds a row to `adoption/decisions.md` saying it was removed.
- **If it came in as a plugin:** `node tools/installed.mjs undo <setup> pack-audio-video-media` shows what goes and prints the command; run `claude plugin uninstall audio-video-media@my-studio-os --scope user --keep-data`, then `claude plugin list --json > <setup>/adoption/plugins/list.json` and `node tools/installed.mjs undo <setup> pack-audio-video-media --yes --plugins-json <setup>/adoption/plugins/list.json`, then `node tools/plugin-snapshot.mjs --remove <setup> audio-video-media --yes`, and add the row to `adoption/decisions.md`. When no kit plugin is left, `claude plugin marketplace remove my-studio-os`, and the snapshot folder can go.

## Watch out

- **The entry is the one cost every session:** about 69 tokens (estimate). Its index, about 1,100 tokens (estimate), loads when a media task comes up, and each skill only when it is used.
- **Paid and public steps need your approval.** The skills that call a paid service or post media stop and ask first; keep that behaviour when you adapt them.
- **Your media is session content.** Frames and transcripts that Claude reads go over the network like any other session content ([docs/facts.md](../docs/facts.md), "Claude Code: plans, account, attribution and where session content goes"). Check your company's data rules before you give Claude a recording of a customer or a colleague.
- **Downloading a video you do not own** is not what the clipping skill is for; it states that the video is yours.
