# Changelog

Each export adds a section at the top. `drill-to-adopt` in update mode reads this file.

## v3.6.0 (2026-11-28)

- git-guardrails 2.1.0 reads more of what a command line runs, such as the command inside a wrapper program, a line continued onto the next and a backtick span, with 37 new cases in its test table. A command nested deeper than the guard reads, and one that runs its reader out of stack, are now refused whatever they run; in v3.5.1 and earlier a command nested that deep ran unread. Four known gaps are added to the skill and SECURITY.md: three shapes the guard cannot read, and a line slow enough to read that the hook times out. If you installed git-guardrails, take this version.
- drawio-diagrams runs its scripts with uv run --no-project python, so it never sets up a Python project in the folder you run it from; its card says so.
- The research story (examples/the-holdout-that-said-no.md), module 12 and the sealed-holdout and baseline-before-claim cards now tell what a later review of that run found: an honest margin of error would have stopped the survivor on the training data, the seal leaked, and the control was not matched in time. New lessons in the story and module 12: count overlapping evidence once, match each control in time, leave a gap at the cut-off, and pin the code as well as the plan.
- Hand-written pages checked against the studio's changes since v3.4.0: module 02 says the studio now names a model and an effort level for each job, the grant example tells where its guard did not run and that a yes may come as an approval ticket, and START-HERE says the scanner leaves out folders such as node_modules.
- Maintainers: release-files.mjs state checks any commit's state, against its own files or another commit's (--files), with an error instead of a crash on an older form, and MAINTAINING gives the route for a published state found stale and says the kit's own guard refuses the publish build's two lines. The audit test's sandbox turns off git's background maintenance, a candidate cause of one macOS CI failure, not reproduced.
- Every file this release changed, under its item: [docs/releases/v3.6.0.md](docs/releases/v3.6.0.md).

**Changed:** `agent:sherlock-researcher`, `practice:baseline-before-claim`, `practice:sealed-holdout`, `skill:dispatching-parallel-agents`, `skill:drawio-diagrams`, `skill:git-guardrails`, `skill:improve`, `skill:subagent-driven-development`, `skill:writing-plans`

## v3.5.1 (2026-11-28)

- tools/check-setup.mjs now stops a check step together with everything it started when the step runs past its time, prints more than 1 MiB, or the check is interrupted. Before, on Windows, a timed-out step left its shell and its commands running in the background. A step that prints more than 1 MiB now fails its item, where the whole run used to stop with an error.
- Maintainers: on Linux and macOS, the audit test's time-limit case no longer depends on how fast the machine is. release-files.mjs check also fails when a release commit's tools/export/state.json does not match its files: v3.5.0's state kept the old hashes of 13 cards fixed after its release run, and v3.5.1's state starts from the hashes v3.5.0 shipped. The catalog is the one v3.5.0 shipped.
- Every file this release changed, under its item: [docs/releases/v3.5.1.md](docs/releases/v3.5.1.md).

No catalog changes.

## v3.5.0 (2026-11-26)

- The README and START-HERE lead with the adoption protocol and name the short path: "Start with continuity" gives a first result in one sitting, proved in a fresh session (#3, #28, #29).
- The drill now reads its phases one at a time: about 7,700 tokens before its first question instead of about 28,000, and START-HERE says what each phase reads (#58).
- The drill warns before an adoption adds more skills than Claude can tell apart, and asks once whether your adoption/ folder stays out of git (#26, #62).
- Every install is recorded in adoption/installed.json, with a hash of each file and settings key it wrote; tools/check-setup.mjs checks your setup without Claude, and tools/installed.mjs undo takes an item out from that record (#60, #11, #12).
- Eleven cards carry a check block that runs without Claude, held to a short list of reading commands; CI installs, checks and undoes every skill, agent and domain the kit ships (#32).
- At the end of an adoption the drill writes a receipt with nothing private in it, and there is a form to send it as an adoption report (#30, #9).
- examples/adoption-run-7.md is one whole adoption, turn by turn, from a trial run with a scripted persona (#63).
- docs/facts.md: every fact is dated, fast-moving facts are checked every 30 days, and the stale ones were refreshed; new pages say which other agent tools read the kit's files and how the kit compares with Claude Code's own features (#65, #4, #14).
- Cards are held to a size, the export reports skills whose descriptions overlap, and the git hooks template says who sets the hooks folder (#59, #61, #35).
- docs/studio-use.md counts the studio's own use, with each method; docs/trials.md records the trial of a domain as a Claude Code plugin, and a claude.ai trial is ready to run (#31, #27, #64).
- New in the design domain: a business-card skill that makes a two-sided, print-ready PDF and a QR code that saves your contact, made and checked by script without your details leaving the machine.
- Maintainers: the changelog now lists practices, cards and the link-only item, and every item and domain in catalog/features.json carries a content hash; each release after this one writes docs/releases/vX.Y.Z.md, every changed file under its item, with a check before publishing; a weekly links job and a Node 24 job join CI, which runs on Linux only on the private repository; the content lint checks facts' dates, card sizes, check blocks and fenced text; new tests cover the install cycle, the card checks, the phase loads and the release files (#68, #34, #5, #66).
- Every file this release changed, under its item: [docs/releases/v3.5.0.md](docs/releases/v3.5.0.md).

**Changed:** `agent:bob-builder`, `agent:linus-reviewer`, `agent:sherlock-researcher`, `external:skillspector`, `pack:advisor-council-for-big-decisions`, `pack:design-ui-logos-slides-posters`, `practice:claude-ai-project`, `practice:commit-and-pr-writing`, `practice:context-habits`, `practice:decision-log`, `practice:front-door`, `practice:git-hooks`, `practice:git-identity-per-folder`, `practice:grant-ledger`, `practice:long-jobs-in-containers`, `practice:mcp-least-access`, `practice:memory-index`, `practice:merge-commit-only`, `practice:never-share-list`, `practice:project-registry`, `practice:real-data-seed`, `practice:rules-audit`, `practice:rules-on-demand`, `practice:sealed-holdout`, `practice:sensitive-file-deny-rules`, `practice:session-end-check`, `practice:session-start-status`, `practice:setup-check`, `practice:signed-commits`, `practice:vault`, `practice:verify-before-push`, `practice:worktrees`, `skill:brainstorming`, `skill:claim-auditor`, `skill:dispatching-parallel-agents`, `skill:drawio-diagrams`, `skill:finishing-a-development-branch`, `skill:git-guardrails`, `skill:handoff`, `skill:improve`, `skill:receiving-code-review`, `skill:requesting-code-review`, `skill:subagent-driven-development`, `skill:tdd`, `skill:using-agent-skills`, `skill:using-git-worktrees`

## v3.4.0 (2026-11-22)

- The kit now pins its scanner, SkillSpector v2.13.6, by its exact commit, and every scan it records is bound to the exact content the scan read, so a changed item shows as needing a new scan (#53).
- Every item was scanned again with SkillSpector v2.13.6, so most items listed as changed below changed only their recorded verdict and score (each SOURCE.md links its triage); pack:design-ui-logos-slides-posters (6 findings, now 9) and pack:marketing-copy-emails-seo-signups (6, now 8) keep their verdict but have new findings, so read those if you took either. If you installed SkillSpector before this release, replace it with the pinned install line in cards/skillspector.md.
- vet-and-adopt now scans the copy you installed, not only the kit's copy, and tools/compare-install.mjs shows how your installed copy differs from the kit's (#54).
- The audit in drill-to-adopt now runs as a script, tools/audit.mjs, that prints names only and never opens files that hold tokens; Node.js 22 is recommended (#55).
- SECURITY.md and START-HERE show how to check that your clone is the signed release (#56).
- GitHub's settings on the public repository enforce the release rules: a release reaches main only when its tests have passed on Linux, Windows and macOS, its scan has passed and its commit has a verified signature, and a pushed release tag cannot be moved or deleted (#57).
- Export and catalog leftovers are fixed: the shipped text no longer names things only the studio has, the wrangler init command is pinned to a version, and the writing-great-skills description now points to vet-and-adopt (#67).
- Maintainers: a CI scan job runs the pinned scanner on release branches, by hand and weekly on the public repository; the release's triage gate fails every item changed since its scan; the publish steps check that the rulesets are active, push the release branch only after the count, tree, release-key and history checks, make a signed tag and check the release key before main and the tag move; dev pull requests merge on a local npm test run; the scanner gate holds every install line to the pinned commit, the names gate reads descriptions, the lint refuses literal byte-order marks, a SOURCE.md with no findings says so, and from the next release the changelog also lists an item whose finding count changed.

**Changed:** `pack:android-swiftui-react-native-app-building`, `pack:app-legal-privacy-terms-store-review`, `pack:audio-video-media`, `pack:engineering-testing-performance-code-design`, `pack:games-design-prototype-playtest-assets`, `pack:godot-camera-shaders-particles-export`, `pack:marketing-plans-offers-pricing-launches`, `pack:mobile-apps-flutter-firebase`, `pack:phone-app-testing-release-and-agents`, `pack:python-backend-fastapi-docker-agents`, `pack:stock-research-backtests-trading-safety`, `pack:unity-editor-scripts-prefabs-builds`, `pack:web-api-security-login-and-graphql`, `pack:web-astro-cloudflare-gsap-performance`, `pack:web-search-and-scraping-into-files`, `skill:brainstorming`, `skill:claim-auditor`, `skill:diagnosing-bugs`, `skill:drawio-diagrams`, `skill:executing-plans`, `skill:finishing-a-development-branch`, `skill:git-cleanup`, `skill:git-guardrails`, `skill:improve`, `skill:subagent-driven-development`, `skill:tdd`, `skill:using-agent-skills`, `skill:using-git-worktrees`, `skill:writing-great-skills`

## v3.3.0 (2026-11-21)

- What ships works: the fixes for public issues #45, #47, #48, #49, #51 and #52, found by running what the kit ships.
- Skills, agents and domains point only at skills the kit ships, except one description that pairs with the studio's vetting skill, and carry far fewer of the studio's own rules, paths and memory notes; each card or its module page names what is left and what to put in its place.
- Catalog scripts: the plan-runner scripts take exactly the task you name, stop at the next heading of the same level, and run even when unpacked without their executable bit; the media scripts run through a link; the legal and brand scripts read Windows paths and property lists in any key order, and exit honestly when they cannot do their job; the debugging loop stops with a message when no one is at a terminal; the polluter finder handles spaces in paths.
- The git guard reads hook input that starts with a byte order mark, as some shells send it, instead of refusing every git command.
- Domains: every entry names its scripts from the domain's folder; the council seats read their skill files in the domain; the legal domain keeps its one worked example in references/worked-example.md, and its gates speak about your app, not that one.
- Cards: steps and checks that failed on Windows are fixed; checks that could pass without testing anything now test; Detect only reads; figures are measured on what ships and checked against what they name; the plugin check reads claude plugin list; cards describe the catalog this release ships.
- Practices: session-start-status reads the state date only from its own section; the canary and the throwaway repositories in card checks commit under their own identity, unsigned; memory-index and rules-on-demand accept links with a #section; signed-commits asks before Undo overwrites a setting you changed since; verify-before-push finds the shells a new window would find. The lists below do not count practices yet (issue #34).
- Maintainers: the export cuts the studio's own blocks from shipped text and gates studio words, skill names the kit does not ship and JSON that does not parse, and marks every shipped script executable; studio rewrites match in any case and keep a capital at the start of a sentence; card figures are measured on the shipped copy and checked by label; docs/MAINTAINING.md lists the four local files and every gate.

**Changed:** `agent:bob-builder`, `agent:linus-reviewer`, `agent:sherlock-researcher`, `pack:advisor-council-for-big-decisions`, `pack:android-swiftui-react-native-app-building`, `pack:app-legal-privacy-terms-store-review`, `pack:audio-video-media`, `pack:dependency-supply-chain-risk-checks`, `pack:design-ui-logos-slides-posters`, `pack:django-flask-laravel-shops-and-chat`, `pack:engineering-testing-performance-code-design`, `pack:games-design-prototype-playtest-assets`, `pack:godot-camera-shaders-particles-export`, `pack:learning-lessons-explanations-practice`, `pack:marketing-copy-emails-seo-signups`, `pack:marketing-plans-offers-pricing-launches`, `pack:mobile-apps-flutter-firebase`, `pack:phone-app-testing-release-and-agents`, `pack:python-backend-fastapi-docker-agents`, `pack:stock-research-backtests-trading-safety`, `pack:unity-editor-scripts-prefabs-builds`, `pack:web-api-security-login-and-graphql`, `pack:web-astro-cloudflare-gsap-performance`, `pack:web-search-and-scraping-into-files`, `skill:brainstorming`, `skill:claim-auditor`, `skill:diagnosing-bugs`, `skill:drawio-diagrams`, `skill:drill-to-plan`, `skill:executing-plans`, `skill:finishing-a-development-branch`, `skill:git-cleanup`, `skill:git-guardrails`, `skill:handoff`, `skill:improve`, `skill:subagent-driven-development`, `skill:using-agent-skills`, `skill:using-git-worktrees`, `skill:writing-plans`

## v3.2.1 (2026-11-19)

- The git guard's case table now runs in CI on Linux, Windows and macOS, as the v3.2.0 notes said: tools/export/test/guard-cases.test.mjs sends each of its 173 cases to the shipped guard.
- git-guardrails: the Windows and macOS example paths show `<you>` for your user name, like the Linux one.

**Changed:** `skill:git-guardrails`

## v3.2.0 (2026-11-19)

- The safety release: the git guard reads commands the way git does and blocks when it cannot; the commit and session hooks stop what they promise and stop refusing ordinary work; unsafe catalog content fixed; the legal domain gives a verdict with its limits, its sources re-verified.
- Maintainers: a risky-patterns gate, strict front matter in the lint, the guard's case table in CI.
- Practices: changed git-guardrails 2.0.0, now a Node.js 22 hook that parses each command and refuses what it cannot read, with `onFailure: block` in its settings entry (Claude Code v2.1.295 or later); version 1.4.0's bash script is replaced; git-hooks, whose pre-commit and commit-msg checks no longer refuse merges, headings, version numbers, verbose commits or a broken gitleaks config, read UTF-16 files and quoted paths, and check lockfiles and other files marked `-diff` like plain text; never-share-list, where a comment is a line starting with `# ` or ` # ...` after a term, `\#` writes a literal `#`, and UTF-16 lists are read; session-end-check, which also stops for repositories it cannot read and raises old commits once per session; session-start-status, which tests each git guard with a fake force-push and no longer stays silent about repositories it cannot read; setup-check, which runs that guard test too; worktrees and using-git-worktrees, which branch with `--no-track` and list ignored files before removing a worktree; merge-commit-only, which adds its refusals to the 2.0.0 guard's rules. The lists below do not count practices yet (issue #34).
- Module 09 no longer says the kit has no supply-chain skill: `supply-chain-risk-auditor` ships in the dependency supply-chain risk checks domain. Modules 02, 04 and 06 were reread against this release.

**Changed:** `pack:advisor-council-for-big-decisions`, `pack:android-swiftui-react-native-app-building`, `pack:app-legal-privacy-terms-store-review`, `pack:audio-video-media`, `pack:dependency-supply-chain-risk-checks`, `pack:design-ui-logos-slides-posters`, `pack:django-flask-laravel-shops-and-chat`, `pack:engineering-testing-performance-code-design`, `pack:games-design-prototype-playtest-assets`, `pack:godot-camera-shaders-particles-export`, `pack:learning-lessons-explanations-practice`, `pack:marketing-copy-emails-seo-signups`, `pack:marketing-plans-offers-pricing-launches`, `pack:mobile-apps-flutter-firebase`, `pack:phone-app-testing-release-and-agents`, `pack:python-backend-fastapi-docker-agents`, `pack:stock-research-backtests-trading-safety`, `pack:unity-editor-scripts-prefabs-builds`, `pack:web-api-security-login-and-graphql`, `pack:web-astro-cloudflare-gsap-performance`, `pack:web-search-and-scraping-into-files`, `skill:executing-plans`, `skill:finishing-a-development-branch`, `skill:git-cleanup`, `skill:git-guardrails`, `skill:using-git-worktrees`

## v3.1.1 (2026-11-10)

- Deny rules for secret files: checked headless on macOS as well as Windows. On both, grep -r through the shell printed every denied file, on macOS the hidden .env included, while the Grep tool left them out, so the card and SECURITY.md no longer call that gap Windows-only.
- The legal domain quotes Apple's and Google's store rules only in short extracts, each with the rule or Help article number and the URL, and paraphrases the rest (12 of 70 quotes kept); it no longer calls those rules freely citable or asks Claude to re-fetch their pages, it calls Exodus AGPL-3.0, and it says your own Terms need no MIT notice for its two MIT-derived clauses.
- Practices: changed sensitive-file-deny-rules (the card above) and git-guardrails 1.4.0, which refuses two more ways to skip the hooks (the shortest prefixes of the skip flag, and the environment variables that set the hooks folder for one command) and lists the gaps it keeps; the lists below do not count practices yet (issue #34).
- Maintainers: tools/export/scans.json and scan-triage.md hold the 2026-11-10 rescan of all 45 items; only git-guardrails (now 100/100, 4 findings) and the legal domain (17 findings) changed, and each new finding is triaged as a false positive.

**Changed:** `pack:app-legal-privacy-terms-store-review`, `skill:git-guardrails`

## v3.1.0 (2026-11-10)

- Fixes and trust: the issues the November 2026 outside reviews and the maintainer review raised for this release (public issues #2, #6, #7, #8, #10, #24, #25, #33).
- Practices: added sensitive-file-deny-rules (deny rules for secret files, enforced by Claude Code); changed git-hooks and never-share-list (you set the hooks folder yourself, in your own terminal) and git-guardrails 1.3.0 (refuses more ways to skip the hooks).
- A domain whose text partly follows outside work now says so in its SOURCE.md, and THIRD_PARTY_NOTICES lists its credits.
- Maintainers: scan records for domains and a triage gate that checks the scanner's finding count; the studio_sources front-matter key; a publish procedure through a release/vX.Y.Z branch and a green three-system CI run; credit-file detection in the build.

**Changed:** `pack:advisor-council-for-big-decisions`, `pack:android-swiftui-react-native-app-building`, `pack:app-legal-privacy-terms-store-review`, `pack:audio-video-media`, `pack:dependency-supply-chain-risk-checks`, `pack:design-ui-logos-slides-posters`, `pack:django-flask-laravel-shops-and-chat`, `pack:engineering-testing-performance-code-design`, `pack:games-design-prototype-playtest-assets`, `pack:godot-camera-shaders-particles-export`, `pack:learning-lessons-explanations-practice`, `pack:marketing-copy-emails-seo-signups`, `pack:marketing-plans-offers-pricing-launches`, `pack:mobile-apps-flutter-firebase`, `pack:phone-app-testing-release-and-agents`, `pack:python-backend-fastapi-docker-agents`, `pack:stock-research-backtests-trading-safety`, `pack:unity-editor-scripts-prefabs-builds`, `pack:web-api-security-login-and-graphql`, `pack:web-astro-cloudflare-gsap-performance`, `pack:web-search-and-scraping-into-files`, `skill:brainstorming`, `skill:claim-auditor`, `skill:diagnosing-bugs`, `skill:dispatching-parallel-agents`, `skill:drawio-diagrams`, `skill:drill-to-plan`, `skill:executing-plans`, `skill:finishing-a-development-branch`, `skill:git-cleanup`, `skill:git-guardrails`, `skill:handoff`, `skill:improve`, `skill:receiving-code-review`, `skill:requesting-code-review`, `skill:subagent-driven-development`, `skill:tdd`, `skill:using-agent-skills`, `skill:using-git-worktrees`, `skill:verification-before-completion`, `skill:writing-great-skills`, `skill:writing-plans`

## v3.0.1 (2026-11-09)

- The claude.ai bundle tests now check the zip with unzip on Linux, where tar cannot read zips.
- Maintainers: tools/export/test/upload-bundle.test.mjs lists and extracts the bundle zips with unzip on Linux and with bsdtar on Windows and macOS; a missing reader fails with a message.

No catalog changes.

## v3.0.0 (2026-11-09)

- The core plus domains: the studio's own skills, organised by job, installed only when you adopt a domain.
- Maintainers: the export reads the hub's library packs (a pack kind in the manifest, a computed ship rule with per-skill withheld reasons and an optional hold, hub-only packs that need no entry and whose names are denied in every built file), writes catalog/packs and a domains section in features.json and FEATURES.md, builds claude.ai zips with tools/upload-bundle.mjs, prints every removal with its replacement in the changelog, lists outside data notices, prunes the router skill to what ships, neutralises working-folder names, holds card token figures to the shipped files in npm test, and stamps the release version into the manifest.

**Added:** `pack:advisor-council-for-big-decisions`, `pack:android-swiftui-react-native-app-building`, `pack:app-legal-privacy-terms-store-review`, `pack:audio-video-media`, `pack:dependency-supply-chain-risk-checks`, `pack:design-ui-logos-slides-posters`, `pack:django-flask-laravel-shops-and-chat`, `pack:engineering-testing-performance-code-design`, `pack:games-design-prototype-playtest-assets`, `pack:godot-camera-shaders-particles-export`, `pack:learning-lessons-explanations-practice`, `pack:marketing-copy-emails-seo-signups`, `pack:marketing-plans-offers-pricing-launches`, `pack:mobile-apps-flutter-firebase`, `pack:phone-app-testing-release-and-agents`, `pack:python-backend-fastapi-docker-agents`, `pack:stock-research-backtests-trading-safety`, `pack:unity-editor-scripts-prefabs-builds`, `pack:web-api-security-login-and-graphql`, `pack:web-astro-cloudflare-gsap-performance`, `pack:web-search-and-scraping-into-files`

**Changed:** `agent:linus-reviewer`, `agent:sherlock-researcher`, `skill:brainstorming`, `skill:claim-auditor`, `skill:diagnosing-bugs`, `skill:dispatching-parallel-agents`, `skill:drawio-diagrams`, `skill:drill-to-plan`, `skill:executing-plans`, `skill:finishing-a-development-branch`, `skill:git-cleanup`, `skill:git-guardrails`, `skill:handoff`, `skill:improve`, `skill:receiving-code-review`, `skill:requesting-code-review`, `skill:subagent-driven-development`, `skill:tdd`, `skill:using-agent-skills`, `skill:using-git-worktrees`, `skill:verification-before-completion`, `skill:writing-great-skills`, `skill:writing-plans`

**Removed:** `agent:atlas-operator`, `agent:fred-advocate`, `agent:jony-designer`, `agent:karen-skeptic`, `agent:lorn-founder`, `agent:marie-architect`, `agent:midas-treasurer`, `agent:saul-counsel`, `skill:building-pydantic-ai-agents`, `skill:claude-md-curator`, `skill:codebase-design`, `skill:council`, `skill:frontend-design`, `skill:modern-python`, `skill:production-fastapi`, `skill:supply-chain-risk-auditor`

**Removed in this version, with what replaces each:**

- `skill:ab-testing`, `skill:ai-seo`, `skill:analytics`, `skill:aso`, `skill:churn-prevention`, `skill:cold-email`, `skill:content-strategy`, `skill:copy-editing`, `skill:copywriting`, `skill:cro`, `skill:emails`, `skill:onboarding`, `skill:paywalls`, `skill:programmatic-seo`, `skill:seo-audit`, `skill:signup` → the domain `marketing-copy-emails-seo-signups`
- `skill:ad-creative`, `skill:community-marketing`, `skill:competitor-profiling`, `skill:competitors`, `skill:customer-research`, `skill:launch`, `skill:lead-magnets`, `skill:marketing-ideas`, `skill:marketing-plan`, `skill:marketing-psychology`, `skill:offers`, `skill:pricing`, `skill:product-marketing`, `skill:public-relations`, `skill:referrals`, `skill:social` → the domain `marketing-plans-offers-pricing-launches`
- `external:anthropic-document-skills` → none in this kit; the document skills built into claude.ai are switched on in its settings (docs/facts.md, "claude.ai: custom skills and the built-in document skills")
- `skill:astro-dev`, `skill:build-local-site`, `skill:gsap-core`, `skill:gsap-scrolltrigger`, `skill:gsap-timeline`, `skill:schema`, `skill:site-architecture`, `skill:web-perf`, `skill:workers-best-practices`, `skill:wrangler` → the domain `web-astro-cloudflare-gsap-performance`
- `agent:atlas-operator`, `agent:fred-advocate`, `agent:jony-designer`, `agent:karen-skeptic`, `agent:lorn-founder`, `agent:marie-architect`, `agent:midas-treasurer`, `agent:saul-counsel`, `skill:council` → the domain `advisor-council-for-big-decisions`
- `skill:brand`, `skill:frontend-design`, `skill:iso-figures`, `skill:motion-design`, `skill:motion-dev-animations`, `skill:review-animations`, `skill:ui-ux-pro-max` → the domain `design-ui-logos-slides-posters`
- `skill:browser-testing-with-devtools`, `skill:codebase-design`, `skill:performance-optimization` → the domain `engineering-testing-performance-code-design`
- `skill:building-pydantic-ai-agents`, `skill:modern-python`, `skill:production-docker`, `skill:production-fastapi` → the domain `python-backend-fastapi-docker-agents`
- `skill:claude-md-curator`, `skill:firebase-apk-scanner`, `skill:ponytail-audit`, `skill:save-session`, `skill:start-project`, `skill:update-wiki-graph` → no longer part of the kit
- `external:coding-guidelines` → the practice `practice:coding-guidelines`, the same four principles in the kit's own words, in `templates/rules/coding-guidelines.md`
- `skill:firebase-auth-basics`, `skill:firebase-basics`, `skill:firebase-crashlytics`, `skill:firebase-firestore`, `skill:firebase-hosting-basics`, `skill:firebase-remote-config-basics`, `skill:firebase-security-rules-auditor`, `skill:flutter-add-integration-test`, `skill:flutter-add-widget-preview`, `skill:flutter-add-widget-test`, `skill:flutter-apply-architecture-best-practices`, `skill:flutter-build-responsive-layout`, `skill:flutter-fix-layout-issues`, `skill:flutter-implement-json-serialization`, `skill:flutter-setup-declarative-routing`, `skill:flutter-setup-localization`, `skill:flutter-use-http-package`, `skill:using-firebase` → the domain `mobile-apps-flutter-firebase`
- `skill:godot-audit`, `skill:godot-camera-systems`, `skill:godot-export-builds`, `skill:godot-particles`, `skill:godot-shaders-basics`, `skill:godot-tweening` → the domain `godot-camera-shaders-particles-export`
- `skill:legal-analytics-consent`, `skill:legal-apple-gate`, `skill:legal-cross-store`, `skill:legal-data-surface-scan`, `skill:legal-doc-draft`, `skill:legal-flow-grader`, `skill:legal-gdpr-audit`, `skill:legal-guardrails`, `skill:legal-health-claims`, `skill:legal-play-gate`, `skill:legal-privacy-review`, `skill:legal-reg-monitor`, `skill:legal-signoff-orchestrator`, `skill:legal-terms-review-nl`, `skill:legal-withdrawal-check` → the domain `app-legal-privacy-terms-store-review`
- `external:outside-workflow-plugin` → the core skills this kit ships replace it; it was the outside workflow plugin recommended in v2, so uninstall it if you added it
- `skill:supply-chain-risk-auditor` → the domain `dependency-supply-chain-risk-checks`
- `skill:teach` → the domain `learning-lessons-explanations-practice`

## v2.0.3 (2026-11-03)

- Tests now run on GitHub for every push and pull request, on Windows, macOS and Linux with Node 22, and the README shows their badge.
- `SECURITY.md` says how to report a vulnerability privately, and lists which protections the kit enforces in code and which are instructions Claude follows, with their known gaps.
- `CONTRIBUTING.md` and two issue forms (a bug, and a step that confused you) say how a change reaches the kit: issues first, and a pull request as a proposal that ships in the next release.
- `docs/trials.md` records how the adoption was tested, by agents playing adopters: what broke, what was fixed, and what that does not prove.
- The quick start says its commands work in bash, zsh and PowerShell, not in cmd.exe.
- Maintainers: a test workflow in `.github/workflows/test.yml` (read-only permissions, actions pinned to commit SHAs), issue forms in `.github/ISSUE_TEMPLATE/`, the export gates accept `.github/`, `SECURITY.md` and `CONTRIBUTING.md`, and `docs/MAINTAINING.md` asks every release to name maintainer-facing changes like these.

No catalog changes.

## v2.0.2 (2026-11-02)

- The README is restructured and shorter: what the kit is, why, who it is for, the five phases in one table, a quick start, and what is inside; it opens with a banner (`docs/banner.png`).

No catalog changes.

## v2.0.1 (2026-11-02)

- The kit is now public under the MIT licence (`LICENSE`), so you can clone it without an invite or a GitHub account; the third-party skills in `catalog/skills/` keep their own licences, listed in `docs/THIRD_PARTY_NOTICES.md`.
- The README is rewritten for someone who has never seen the kit, and START-HERE now says what each step should show, how to stop and pick up again, and where you start Claude Code for daily work; install steps for later items moved to `docs/install-reference.md`.
- A first adoption is shorter and ends with proof: its questions cover only the first wave, at most about 8 items; defaults that follow from your setup come as one list you keep in one reply; the menu shows modules first, and their items only when you open one; and the first sitting ends with a new session, in a second terminal, answering from your files. The other items you chose wait under Later waves, and none is dropped.
- The drill asks one question per message, each with a recommended option that Not sure takes, asks your data rules before it suggests where anything is stored, and hands you the commands you run yourself as one block.
- `git-guardrails` 1.2.0 still blocks when jq is missing, where the 2.0.0 copy let every command through, and now also blocks history rewrites, skipped hooks, remote branch deletes and more spellings of a force-push; if you adopted it from 2.0.0, update it.
- Cards and modules now rest on dated, sourced lines in `docs/facts.md`, and wrong advice is corrected: a `CLAUDE.local.md` stops Claude Code reading `AGENTS.md` unless it starts with `@AGENTS.md`, a `!` command is no longer offered for passwords or sign-ins, and an MCP secret passed with `--env` or `--header` is treated as stored in plain text in `~/.claude.json`, so the cards use a `${VAR}` reference instead.

**Changed:** `agent:atlas-operator`, `agent:bob-builder`, `agent:fred-advocate`, `agent:jony-designer`, `agent:linus-reviewer`, `agent:lorn-founder`, `agent:saul-counsel`, `agent:sherlock-researcher`, `skill:brainstorming`, `skill:building-pydantic-ai-agents`, `skill:claim-auditor`, `skill:claude-md-curator`, `skill:codebase-design`, `skill:council`, `skill:diagnosing-bugs`, `skill:dispatching-parallel-agents`, `skill:drawio-diagrams`, `skill:drill-to-plan`, `skill:executing-plans`, `skill:finishing-a-development-branch`, `skill:frontend-design`, `skill:git-cleanup`, `skill:git-guardrails`, `skill:handoff`, `skill:improve`, `skill:modern-python`, `skill:production-fastapi`, `skill:receiving-code-review`, `skill:requesting-code-review`, `skill:subagent-driven-development`, `skill:supply-chain-risk-auditor`, `skill:tdd`, `skill:using-agent-skills`, `skill:using-git-worktrees`, `skill:verification-before-completion`, `skill:writing-great-skills`, `skill:writing-plans`

## v2.0.0 (2026-11-02)

- Studio OS v2: a clean adoption kit. You adopt the studio's way of working piece by piece through drill-to-adopt and vet-and-adopt; nothing is installed for you.
- Replaces the populated v1 export, whose history is archived privately.

**Added:** `agent:atlas-operator`, `agent:bob-builder`, `agent:fred-advocate`, `agent:jony-designer`, `agent:karen-skeptic`, `agent:linus-reviewer`, `agent:lorn-founder`, `agent:marie-architect`, `agent:midas-treasurer`, `agent:saul-counsel`, `agent:sherlock-researcher`, `skill:brainstorming`, `skill:building-pydantic-ai-agents`, `skill:claim-auditor`, `skill:claude-md-curator`, `skill:codebase-design`, `skill:council`, `skill:diagnosing-bugs`, `skill:dispatching-parallel-agents`, `skill:drawio-diagrams`, `skill:drill-to-plan`, `skill:executing-plans`, `skill:finishing-a-development-branch`, `skill:frontend-design`, `skill:git-cleanup`, `skill:git-guardrails`, `skill:handoff`, `skill:improve`, `skill:modern-python`, `skill:production-fastapi`, `skill:receiving-code-review`, `skill:requesting-code-review`, `skill:subagent-driven-development`, `skill:supply-chain-risk-auditor`, `skill:tdd`, `skill:using-agent-skills`, `skill:using-git-worktrees`, `skill:verification-before-completion`, `skill:writing-great-skills`, `skill:writing-plans`

