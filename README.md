# agent-skills

Personal collection of agent skills, installable via the [`skills` CLI](https://github.com/vercel-labs/skills).

## Install

```bash
# List available skills
npx skills add Mark-Life/agent-skills --list

# Install all skills for Claude Code
npx skills add Mark-Life/agent-skills -a claude-code

# Install a specific skill
npx skills add Mark-Life/agent-skills --skill session-report

# Update later
npx skills update
```

Pin to a tag/branch:

```bash
npx skills add https://github.com/Mark-Life/agent-skills/tree/v1.0.0
```

## Skills

Skills are grouped into catalog folders under `skills/<group>/`.

### Coding Workflows

| Skill | Description |
| --- | --- |
| [`product`](skills/coding-workflows/product/SKILL.md) | Product taste for shaping what to build, grown one principle at a time. Currently: *boil the ocean* (scope the ambition to what agents made possible), *the primitive is the product* (name the capability others compose on; schema, errors and guarantees are the surface), *the work announces itself* (start from a signal, not a prompt; reversibility draws the autonomy boundary), and *grow a second nervous system* (declare capabilities for machines, discover them lazily, and expose a core beneath the experience — agents are how humans find you). |
| [`new-project`](skills/coding-workflows/new-project/SKILL.md) | Scaffold a brand-new project from a personal monorepo template: Effect (`Mark-Life/effect-monorepo`) by default, Next.js (`Mark-Life/netxjs-monorepo`) when asked. |
| [`observability`](skills/coding-workflows/observability/SKILL.md) | Instrument a TypeScript service so production is answerable: one wide event per request, job or run, high-cardinality fields, closed outcome unions, two-tier span names, bounded metric tags, config-gated OTel export, and tail sampling. Owns logging, tracing and metrics decisions. |
| [`browser`](skills/coding-workflows/browser/SKILL.md) | Work in the user's real browser, with their logins, through [Executor Browse](https://executor.sh/browse): pick an identity, use an own tab, go headless for screenshots and JavaScript, fall back to `agent-browser`. |
| [`media-cdn`](skills/coding-workflows/media-cdn/SKILL.md) | Put a local file on a `media-cdn-service` deployment and hand back a public URL — one zero-dependency CLI for upload, list, publish/unpublish, download, and whoami, credentials from `~/.agents/.env.local` or `--env <path>`. |
| [`full-cycle`](skills/coding-workflows/full-cycle/SKILL.md) | Carry an idea to a reviewed, ready PR: survey into a tier list, deep-dive with real measurements and probes, prototype options with pictures and peer research, ask the human at each decision with a recommended pick, implement, review until two rounds come back dry (lenses, unused-code sweep, skeptic validation, picture check), and ship with receipts and visuals. |
| [`full-project`](skills/coding-workflows/full-project/SKILL.md) | Take an idea for a whole project (package, app, business, or no code at all) to a finished one: search what already exists and say so, check names and domains live, agree on a short goal list, then build, review and improve step by step until every goal is proven, and present it. Asks once before anything public or paid. |
| [`pr-issue`](skills/coding-workflows/pr-issue/SKILL.md) | Write PR, issue, and ticket titles and bodies in plain words a non-technical reader follows, in Vim's `area: summary` style — `Problem:`/`Solution:`/`Evidence:`/`Risks:` for PRs, `Problem:`/`Reproduction:`/`Expected vs actual:`/`Proposed solution:` for issues. A stack of PRs gets `gh stack` steps and a gains-and-costs overview on its bottom PR. A change to a mechanism with no pixels to show — re-renders, data flow, a schema — gets a short before/after motion-schematic GIF. |

### Communication

| Skill | Description |
| --- | --- |
| [`agent-to-human`](skills/communication/agent-to-human/SKILL.md) | Write the final human-facing output — chat reply, summary, status update, PR/issue/commit message — to respect the reader's attention: answer first, cut to the decision, receipts only, plain words, cold reader. Source of truth for output style. |
| [`human-to-agent`](skills/communication/human-to-agent/SKILL.md) | Write instructions an agent will execute — prompts, skills, `CLAUDE.md`/`AGENTS.md` rules, tickets — for predictable behaviour: prompt the positive, leading words, cut no-ops, checkable completion criteria. |
| [`writing-for-readers`](skills/communication/writing-for-readers/SKILL.md) | Write published prose — articles, blog posts, course lessons, landing page copy — in a voice that reads as a person explaining something out loud: what human prose does (first person, admitted limits, named specifics), measured paragraph- and sentence-length variance, twelve named tells to cut (aphorism pair, negate-then-correct, sincerity words, rule of three, em dashes…), and a mechanical pass over the finished draft. |

### Inspect & Debug

| Skill | Description |
| --- | --- |
| [`session-report`](skills/inspect-and-debug/session-report/SKILL.md) | `/session-report <id>` — generate a self-contained HTML report debugging a Claude Code (or Codex) session's context window: token budget, thinking cost, dumb-zone cutoff, full history. |
| [`memory-view`](skills/inspect-and-debug/memory-view/SKILL.md) | `/memory-view [project]` — open a self-contained, secret-redacted HTML explorer of Claude Code's per-project auto-memory. View, search, and browse only — no edits, no curation. |
| [`context-doctor`](skills/inspect-and-debug/context-doctor/SKILL.md) | `/context-doctor` — audit and shrink the fixed context loaded every session (tool/MCP definitions, plugins, skills, subagents, memory/rules) by pruning, gating, or routing what's loaded but unused. |
| [`harness-doctor`](skills/inspect-and-debug/harness-doctor/SKILL.md) | `/harness-doctor [days]` — the fleet view across every project's transcripts, not just one session: a zero-dependency script mines the last N days into five fact tables (sessions, tools, bash, user messages, errors); the model digs into them and returns a ranked, copy-pasteable list of fixes for wasted wall-clock, tokens, and repeated corrections. |

### Video

| Skill | Description |
| --- | --- |
| [`make-video`](skills/video/make-video/SKILL.md) | Make a short video from scratch with code, in any aspect (16:9, 9:16, 1:1, 4:5): pick a tone with the user, write a story where every feature is a plot beat, drive picture and sound from one `timeline.json`, synthesize sound effects tied to motion, generate voice (macOS `say`, local Kokoro, or ElevenLabs), mix to -14 LUFS, render with Remotion, and prove it with `check.ts`. Ships text breakdowns of four Anomaly launch films as worked examples. |
| [`remotion-video`](skills/video/remotion-video/SKILL.md) | Phone-first rules for Remotion videos: minimum text sizes on a 1080 px frame, the first frame as cover, stats that lead with the change, realistic data in recordings, and an ending that says what the thing is. |
| [`clean-cut`](skills/video/clean-cut/SKILL.md) | Tighten a talking or screen-recorded video without changing what is said, in any language: cut filler sounds (um, uh, э-э-э), throat clears and dead air, keep a longer pause where the screen changes, speed up 1.1x, and render a 1080p preview before the 4K final. Builds on [`video-use`](https://github.com/browser-use/video-use). |

## Repository layout

```
skills/<group>/<name>/  # SHIPPED. `skills add` copies the whole skill folder to the user.
tests/<name>/           # NOT shipped. Unit tests + fixtures.
tests/guard.test.ts     # CI guard: skills/ must hold only runtime artifacts.
skills.sh.json          # display grouping on skills.sh (no effect on the CLI)
```

Skills live in catalog layout (`skills/<group>/<name>/SKILL.md`). The `skills`
CLI resolves `--skill <name>` by the `name` field in frontmatter, not by path,
so the grouping folders don't affect installs.

`npx skills add` copies a skill's **entire** folder to the end user (it only
strips `.git`, `__pycache__`, `__pypackages__`, `metadata.json`). So tests,
fixtures, and dev tooling must live in `tests/`, never inside `skills/<name>/`.
See [`CLAUDE.md`](CLAUDE.md) for the full convention.

```bash
bun test        # run unit + guard tests
```

## Adding a new skill

1. `mkdir -p skills/<group>/<name> && cd skills/<group>/<name>`
2. Create `SKILL.md` with frontmatter:

   ```markdown
   ---
   name: <name>
   description: One sentence describing when the agent should use this skill.
   version: 1.0.0
   ---

   # <Name>

   Instructions for the agent.
   ```

3. Keep the folder lean — runtime files only. Put tests and fixtures in
   `tests/<name>/`, not in the skill folder.
4. Add a row to the table above (under the matching group) and list it in `skills.sh.json`.
5. Commit and push.

## Credits

- [`product`](skills/coding-workflows/product/SKILL.md) — most of its principles
  are distilled from other people's writing; each sourced one is credited in
  [`skills/coding-workflows/product/README.md`](skills/coding-workflows/product/README.md).
- [`pr-issue`](skills/coding-workflows/pr-issue/SKILL.md) — the Vim-style
  `area: summary` commit/PR format (`Problem` / `Solution` / `Security Impact` /
  `Testing`) comes from **[Fatih Arslan](https://arslan.io)**
  ([@fatih](https://github.com/fatih)), shared on X.
- [`human-to-agent`](skills/communication/human-to-agent/SKILL.md) — its
  principles and vocabulary (leading words, no-ops, single source of truth,
  sediment, sprawl) draw from **[Matt Pocock](https://github.com/mattpocock)**'s
  [`writing-great-skills`](https://github.com/mattpocock/skills/tree/main/skills/productivity/writing-great-skills)
  skill.

- [`clean-cut`](skills/video/clean-cut/SKILL.md) — a style layer on
  **[browser-use](https://github.com/browser-use)**'s
  [`video-use`](https://github.com/browser-use/video-use) skill, which provides
  transcription and the editing hard rules.

## Author

Written by **[Andrey Markin](https://andrey-markin.com)** ([@Mark-Life](https://github.com/Mark-Life)).

## License

[MIT](LICENSE) © Mark-Life Ltd and Andrey Markin.

The licence lives at the repo root and covers every skill here. `npx skills add`
copies a skill folder into your project without it, so if you redistribute a
skill, carry this notice with it.
