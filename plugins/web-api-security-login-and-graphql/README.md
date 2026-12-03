# web-api-security-login-and-graphql

Use when the user designs or reviews a web API or OpenAPI file, checks a server's headers and security, adds sign-in, roles or password resets, or builds or fixes a GraphQL API.

One domain of Studio OS as a Claude Code plugin: its entry skill and its skills, byte for byte as the kit ships them in `catalog/packs/web-api-security-login-and-graphql/`. In a plugin every name starts with `web-api-security-login-and-graphql:`.

## What it runs

It ships no scripts: its skills are text Claude reads. A command they lead Claude to run goes through your Claude Code permission settings, as any other command does.

## Scan

- **Last scan:** CAUTION (risk 44/100), SkillSpector v2.13.6 with --no-llm, 2026-11-26; 5 findings, all read: 3 false positives, 2 by design ([triage](https://github.com/Richicinschi/studio-os/blob/main/tools/export/scan-triage.md#packweb-api-security-login-and-graphql-caution-44100-5-findings))

The scan was made on the kit's copy of this domain, and its findings are read in the [scan triage](https://github.com/Richicinschi/studio-os/blob/main/tools/export/scan-triage.md). Scan the copy you install as well, with the kit's `vet-and-adopt` skill, before you use it.

## Install

Install it as the domain card in the kit, `cards/pack-web-api-security-login-and-graphql.md`, says. A plugin from a marketplace added from a folder loads from that folder at every session start, so the card has the kit's `tools/plugin-snapshot.mjs` write this plugin into a snapshot in your setup after your scan, only if its files are unchanged since a check made before the scan, and adds the marketplace `my-studio-os` from that snapshot, never from GitHub or from the kit folder itself, where a later `git pull` would change it unscanned. The card also has the check and the undo.

## Licence

- **Licence:** MIT, the kit's own [LICENSE](https://github.com/Richicinschi/studio-os/blob/main/LICENSE)
