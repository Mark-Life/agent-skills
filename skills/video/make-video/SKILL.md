---
name: make-video
description: Make a short video from scratch with code (product launch, feature demo, announcement, reply to a post, explainer) in any aspect (16:9, 9:16 stories, 1:1, 4:5). Covers story and tone, design, motion, recreated app UI, 3D, AI footage, voice, sound effects tied to motion, music, mix, render and self-check. Use when the user asks to make, produce or animate a video, not to edit existing footage.
version: 1.2.0
---

# Make Video

A good short video is a small film, not a feature list. The viewer stays for the story; the product is the engine of that story. Three words carry this skill: **plot engine** (every feature is a beat that moves the plot), **sync** (every visible event has its sound, from one shared timeline), and **receipts** (a video is done only when `check.ts` output and stills prove it).

Worked examples: four [Anomaly](https://anoma.ly) launch films broken down in [`references/`](references/). Read one before writing the first script.

## Taste: the twelve rules

Each rule is a leading word. The linked file holds the how-to; the reference files hold timestamps.

| Rule | Do this | Where |
|---|---|---|
| **Disguise** | Open as a format the viewer already knows (Loom demo, Zoom call, tweet, interrogation tape, fighting-game VS card). Break it at 15–25% of runtime. | [story.md](story.md) |
| **Plot engine** | Each feature is one beat that pushes the plot. Show the feature acting; skip explaining it. | [story.md](story.md) |
| **Literal** | Take the pitch or the jargon literally. Climb one rung every ~10 s, from plausible to absurd. | [story.md](story.md) |
| **Plant** | Set up each payoff three ways (on-screen text, a VO line, a visible object) before it fires. Say the tagline twice: as a pitch, then as the punchline. | [story.md](story.md) |
| **Deadpan** | Keep the voice calm while the picture escalates. Understate the numbers. | [story.md](story.md), [voice.md](voice.md) |
| **Diegetic** | Put words inside the world: logs, notifications, tabs, clocks, to-do items. Pack frames densely enough that pausing pays off. | [design.md](design.md) |
| **Locked frame** | Hold the camera still; let windows and objects be the actors. Move the camera only with intent. | [motion.md](motion.md) |
| **Accelerate** | Shrink the gaps between events as the peak approaches. | [motion.md](motion.md) |
| **Sync** | One short sound per visible event, placed from the same timeline as the motion. Save the single loudest hit for the climax. | [sound.md](sound.md) |
| **Music cue** | Something on screen starts the music; the punchline stops it dead. Hold music back until the first wrong note. | [sound.md](sound.md) |
| **Breath** | Put black and silence right before the turn or the end card. | [motion.md](motion.md), [mix.md](mix.md) |
| **Whiplash** | End on a tonal flip. The end card is the product's own output or one bright brand card with one call to action. | [design.md](design.md) |

These describe what works in the references. The tone and genre are a choice made per video, at the brief: see **Tone** in [story.md](story.md).

## Pipeline

One file drives the film: `timeline.json` ([timeline.md](timeline.md)). Beats, VO lines, sound events and music cues all carry a time in seconds. [Remotion](https://github.com/remotion-dev/remotion) reads it for motion, `mix.ts` for sound, `check.ts` for verification.

| # | Stage | Output | Read | Done when |
|---|---|---|---|---|
| 0 | Brief | `brief.md` | [story.md](story.md) | Pitch, features, audience, platform, aspect, length, tone, CTA URL, budget tier written down. Tone and aspect were asked, not assumed. |
| 1 | Idea | `ideas.md` | [story.md](story.md) | 5–10 loglines scored, one picked. It names the disguise, the literal reading and the twist. **Gate: user picks.** |
| 2 | Script | `script.md` | [story.md](story.md), [voice.md](voice.md) | Every feature maps to a beat with seconds. VO words ≤ 2.5 × VO seconds. Every payoff has its plant. |
| 3 | Animatic | `animatic.mp4` | [render.md](render.md) | Placeholder stills + scratch VO play at final length. **Gate: user approves before any paid generation.** |
| 4 | Timeline | `timeline.json` | [timeline.md](timeline.md) | Every beat, VO line, sound and music cue has a `t`. |
| 5 | Assets | `assets/`, `CREDITS.md` | [ui-recreation.md](ui-recreation.md), [3d.md](3d.md), [ai-footage.md](ai-footage.md) | Every asset in the script exists; every third-party asset has its license in `CREDITS.md`. |
| 6 | Voice | `vo/*.wav` | [voice.md](voice.md) | A transcript of each line matches the script and each line fits its slot. |
| 7 | Animation | `remotion/` | [motion.md](motion.md), [design.md](design.md), [render.md](render.md) | Stills at every beat look right at the target aspect. |
| 8 | Sound | `sfx/`, `music/` | [sound.md](sound.md) | Every event with an `sfx` has a file; repeated sounds have 2–3 variants. |
| 9 | Mix | `mix.wav` | [mix.md](mix.md) | −14 LUFS integrated, true peak ≤ −1.5 dBTP, VO clear over music. |
| 10 | Render | `out/final-<aspect>.mp4` | [render.md](render.md) | Plays on iOS and in a browser; every requested aspect exists. **Gate: user reviews.** |
| 11 | Self-check | `check/` | [self-check.md](self-check.md) | Every check passes, with receipts in the report. |

Run stages 5, 6 and 8 as parallel subagents, one per scene or asset group, all reading the same `timeline.json`.

## Defaults

| Setting | Default | Change when |
|---|---|---|
| Aspect | 16:9, 1920×1080 | The user names a platform or shape: 9:16 1080×1920 (Stories, Reels, Shorts, TikTok), 1:1 1080×1080, 4:5 1080×1350. Lay out each aspect on purpose ([design.md](design.md)). |
| Length | 30–60 s for a reply or feature; 90–120 s for a launch film | The brief says otherwise. |
| Frame rate | 30 fps | 60 fps for cursor-heavy UI. |
| Loudness | −14 LUFS, TP ≤ −1.5 dBTP | — |
| Tier | Free and local for drafts; paid voice and footage only after the animatic gate | The user sets a budget. |
| Engine | Remotion | Its license does not fit the user's company: see [render.md](render.md). |

## Project layout

```
<project>/video/
├── brief.md  ideas.md  script.md  timeline.json  CREDITS.md
├── bloodshot/        Bloodshot shot sources, if any
├── assets/   vo/   sfx/   music/
├── remotion/          the Remotion project
├── out/               animatic, renders, variants
└── check/             contact sheets, stills, check.ts report
```

## Scripts

Zero-dependency [Bun](https://bun.sh) scripts in [`scripts/`](scripts/). They shell out to `ffmpeg` and `ffprobe` ([ffmpeg](https://ffmpeg.org)), `whisper-cli` ([whisper.cpp](https://github.com/ggml-org/whisper.cpp)), macOS `say` and [uv](https://github.com/astral-sh/uv). Install everything with [setup.md](setup.md).

Run them from the `video/` folder. `scripts/` below means this skill's `scripts/` folder: set `S=<this skill>/scripts`, then `bun $S/sfx.ts --out sfx/`. Paths inside `timeline.json` resolve against the timeline's folder.

| Script | Does |
|---|---|
| `bun scripts/sfx.ts --out sfx/` | Synthesizes UI sounds (click, pop, whoosh, thump, riser, glitch, typing, ding…) with seeded variants. |
| `bun scripts/tts.ts timeline.json [--tier 0\|1\|2] [--takes N]` | One wav per `vo[]` line (macOS `say`, local [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) or [Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS) with `--takes N` take picking, or [ElevenLabs](https://elevenlabs.io/docs)), written to `vo/` and back into the timeline. |
| `bun scripts/mix.ts timeline.json --out mix.wav` | Places VO, sounds and music from the timeline, ducks music, normalizes loudness. |
| `bun scripts/analyze.ts ref.mp4 --out analysis/` | Breaks any video into contact sheets, cuts, sound onsets, loudness and transcript. Use it on a reference the user sends. |
| `bun scripts/check.ts out/final-16x9.mp4 --timeline timeline.json` | Runs the machine checks from [self-check.md](self-check.md). |

## Neighbouring skills

- Phone text sizes, cover frame, stats, ending line: [`remotion-video`](../remotion-video/SKILL.md).
- Editing existing footage (talking head, long recording): [`video-use`](https://github.com/browser-use/video-use). Tightening a recording before it becomes an asset: [`clean-cut`](../clean-cut/SKILL.md).
- Remotion API detail: the official [Remotion agent skills](https://www.remotion.dev/docs/ai/skills).
- Blender scenes through Baku: its own skill at `~/.local/share/baku/current/skills/baku/SKILL.md` ([3d.md](3d.md#rung-3-baku)).
- Path-traced shots through Bloodshot: `skills/bloodshot/SKILL.md` in its checkout ([3d.md](3d.md#rung-3-bloodshot)).

## Report to the user

Lead with the output paths and runtime. Show stills from each beat and the `check.ts` table. Say what was verified by a full watch and what only by machine checks. List any paid spend (characters, seconds of footage) and every license in `CREDITS.md`.
