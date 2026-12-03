# design-ui-logos-slides-posters

Use when the user asks for a logo, poster, business card, presentation or slides, a chart or report or which chart type and colours to use, a style guide, a page from a Figma file, a look and feel, a polish of a bland screen, an app illustration, an animation, motion or scroll effect, a newsletter for email, or an accessibility check. Open this before replying, even to ask questions.

One domain of Studio OS as a Claude Code plugin: its entry skill, its skills, its stubs and its agent, byte for byte as the kit ships them in `catalog/packs/design-ui-logos-slides-posters/`. In a plugin every name starts with `design-ui-logos-slides-posters:`.

## What it runs

It ships 16 scripts. None runs on its own: each runs when you or Claude start it, or, for a template, as part of your project once you copy it in. Claude's starts go through your Claude Code permission settings, as any other command does.

- `skills/design-ui-logos-slides-posters/skills/brand/scripts/self-check.cjs`: A test of the brand scripts: it starts `node` on the scripts beside it, in a temporary folder, and uses no network.
- `skills/design-ui-logos-slides-posters/skills/brand/scripts/sync-brand-to-tokens.cjs`: Copies the colours in your project's `docs/brand-guidelines.md` into `assets/design-tokens.json`, then starts `node` on `.claude/skills/design-system/scripts/generate-tokens.cjs` in your project to rebuild the CSS tokens, when that file is there; the plugin does not ship it. It uses no network itself.
- `skills/design-ui-logos-slides-posters/skills/motion-dev-animations/scripts/selfcheck_validator.py`: A test of `validate_motion_config.py`: it starts Python on that script with test inputs in a temporary folder and uses no network.
- `skills/design-ui-logos-slides-posters/skills/motion-dev-animations/scripts/validate_motion_config.py`: Checks the animation spec files you name against the schema the skill ships, with the `jsonschema` package, which you install yourself; it uses no network and starts no program.
- `skills/design-ui-logos-slides-posters/skills/visual-qa-gate/page-checks.js`: Runs inside a page Claude has open in a browser and returns the visual faults it measures; it uses no network and changes nothing on the page.
- Read and write local files only, with no network and no other program started: `skills/design-ui-logos-slides-posters/skills/accessibility-review/contrast.mjs`, `skills/design-ui-logos-slides-posters/skills/brand/scripts/extract-colors.cjs`, `skills/design-ui-logos-slides-posters/skills/brand/scripts/inject-brand-context.cjs`, `skills/design-ui-logos-slides-posters/skills/brand/scripts/validate-asset.cjs`, `skills/design-ui-logos-slides-posters/skills/business-card/card-check.mjs`, `skills/design-ui-logos-slides-posters/skills/business-card/embed-logo.mjs`, `skills/design-ui-logos-slides-posters/skills/business-card/qr.mjs`, `skills/design-ui-logos-slides-posters/skills/business-card/vcard-qr.mjs`, `skills/design-ui-logos-slides-posters/skills/design-system-capture/merge-colors.mjs`, `skills/design-ui-logos-slides-posters/skills/logo-design/svg-audit.mjs`, `skills/design-ui-logos-slides-posters/skills/platform-formatted-document/check-pasteable-html.mjs`.

## Scan

- **Last scan:** DO_NOT_INSTALL (risk 100/100), SkillSpector v2.13.6 with --no-llm, 2026-12-02; 9 findings, all read: 7 false positives, 2 by design ([triage](https://github.com/Richicinschi/studio-os/blob/main/tools/export/scan-triage.md#packdesign-ui-logos-slides-posters-do_not_install-100100-9-findings))

The scan was made on the kit's copy of this domain, and its findings are read in the [scan triage](https://github.com/Richicinschi/studio-os/blob/main/tools/export/scan-triage.md). Scan the copy you install as well, with the kit's `vet-and-adopt` skill, before you use it.

## Install

Install it as the domain card in the kit, `cards/pack-design-ui-logos-slides-posters.md`, says. A plugin from a marketplace added from a folder loads from that folder at every session start, so the card has the kit's `tools/plugin-snapshot.mjs` write this plugin into a snapshot in your setup after your scan, only if its files are unchanged since a check made before the scan, and adds the marketplace `my-studio-os` from that snapshot, never from GitHub or from the kit folder itself, where a later `git pull` would change it unscanned. The card also has the check and the undo.

## Licence

- **Licence:** MIT, the kit's own [LICENSE](https://github.com/Richicinschi/studio-os/blob/main/LICENSE)
