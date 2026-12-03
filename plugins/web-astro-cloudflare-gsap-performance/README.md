# web-astro-cloudflare-gsap-performance

Use for websites and Cloudflare Workers: Astro pages, deploying or reviewing a Worker (wrangler), GSAP animation (tweens, easing, scroll, timelines), site structure, structured data, speed, local business sites. Open before starting.

One domain of Studio OS as a Claude Code plugin: its entry skill and its skills, byte for byte as the kit ships them in `catalog/packs/web-astro-cloudflare-gsap-performance/`. In a plugin every name starts with `web-astro-cloudflare-gsap-performance:`.

## What it runs

It ships 3 scripts. None runs on its own: each runs when you or Claude start it, or, for a template, as part of your project once you copy it in. Claude's starts go through your Claude Code permission settings, as any other command does.

- `skills/web-astro-cloudflare-gsap-performance/skills/build-local-site/templates/astro.config.mjs`: A template: your Astro site's configuration once you copy it in; Astro reads it when it builds the site.
- `skills/web-astro-cloudflare-gsap-performance/skills/build-local-site/templates/scripts/check-placeholders.mjs`: A template: copied into your site, it runs before each build (the template's `prebuild` script) and reads your source files for placeholders left in; it uses no network.
- `skills/web-astro-cloudflare-gsap-performance/skills/build-local-site/templates/scripts/check-placeholders.test.mjs`: A test of `check-placeholders.mjs`: it starts `node` on that script in temporary folders and uses no network.

## Scan

- **Last scan:** DO_NOT_INSTALL (risk 100/100), SkillSpector v2.13.6 with --no-llm, 2026-11-26; 38 findings, all read: 25 false positives, 13 by design ([triage](https://github.com/Richicinschi/studio-os/blob/main/tools/export/scan-triage.md#packweb-astro-cloudflare-gsap-performance-do_not_install-100100-38-findings))

The scan was made on the kit's copy of this domain, and its findings are read in the [scan triage](https://github.com/Richicinschi/studio-os/blob/main/tools/export/scan-triage.md). Scan the copy you install as well, with the kit's `vet-and-adopt` skill, before you use it.

## Install

Install it as the domain card in the kit, `cards/pack-web-astro-cloudflare-gsap-performance.md`, says. A plugin from a marketplace added from a folder loads from that folder at every session start, so the card has the kit's `tools/plugin-snapshot.mjs` write this plugin into a snapshot in your setup after your scan, only if its files are unchanged since a check made before the scan, and adds the marketplace `my-studio-os` from that snapshot, never from GitHub or from the kit folder itself, where a later `git pull` would change it unscanned. The card also has the check and the undo.

## Licence

- **Licence:** MIT, the kit's own [LICENSE](https://github.com/Richicinschi/studio-os/blob/main/LICENSE)
