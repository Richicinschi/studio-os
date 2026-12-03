# python-backend-fastapi-docker-agents

Use when the user sets up a Python project, builds a FastAPI service, hardens a Docker image, or builds an AI agent in Python with Pydantic AI.

One domain of Studio OS as a Claude Code plugin: its entry skill and its skills, byte for byte as the kit ships them in `catalog/packs/python-backend-fastapi-docker-agents/`. In a plugin every name starts with `python-backend-fastapi-docker-agents:`.

## What it runs

It ships 4 scripts. None runs on its own: each runs when you or Claude start it, or, for a template, as part of your project once you copy it in. Claude's starts go through your Claude Code permission settings, as any other command does.

- `skills/python-backend-fastapi-docker-agents/skills/production-fastapi/templates/error_handlers.py`: A template you copy into your own FastAPI service. There, an unhandled error's traceback is logged, and sent to Sentry when `sentry_sdk` is installed and set up with your DSN.
- `skills/python-backend-fastapi-docker-agents/skills/production-fastapi/templates/health_checks.py`: A template you copy into your own FastAPI service. There, its readiness check queries your database (`SELECT 1`) and pings your Redis.
- `skills/python-backend-fastapi-docker-agents/skills/production-fastapi/templates/logging_config.py`: A template you copy into your own FastAPI service. There, it formats your service's logs and writes them to standard output.
- `skills/python-backend-fastapi-docker-agents/skills/production-fastapi/templates/middleware.py`: A template you copy into your own FastAPI service. There, it handles the HTTP and WebSocket requests your service serves.

## Scan

- **Last scan:** DO_NOT_INSTALL (risk 100/100), SkillSpector v2.13.6 with --no-llm, 2026-11-26; 33 findings, all read: 28 false positives, 5 by design ([triage](https://github.com/Richicinschi/studio-os/blob/main/tools/export/scan-triage.md#packpython-backend-fastapi-docker-agents-do_not_install-100100-33-findings))

The scan was made on the kit's copy of this domain, and its findings are read in the [scan triage](https://github.com/Richicinschi/studio-os/blob/main/tools/export/scan-triage.md). Scan the copy you install as well, with the kit's `vet-and-adopt` skill, before you use it.

## Install

Install it as the domain card in the kit, `cards/pack-python-backend-fastapi-docker-agents.md`, says. A plugin from a marketplace added from a folder loads from that folder at every session start, so the card has the kit's `tools/plugin-snapshot.mjs` write this plugin into a snapshot in your setup after your scan, only if its files are unchanged since a check made before the scan, and adds the marketplace `my-studio-os` from that snapshot, never from GitHub or from the kit folder itself, where a later `git pull` would change it unscanned. The card also has the check and the undo.

## Licence

- **Licence:** MIT, the kit's own [LICENSE](https://github.com/Richicinschi/studio-os/blob/main/LICENSE)
