# OpenCode Automations

Anomaly launch film for [OpenCode](https://opencode.ai) automations. 105.8 s, 1280x720 (16:9), 30 fps. Automations run tasks on triggers (cron, Slack keyword, calendar, iMessage) with no human in the loop.

Use it to study: **Disguise**, **Plant**, **Deadpan**, **Sync**, **Music cue**, **Breath**.

## Logline

A dev records a "quick demo" of automations. His own 2:15 standup chime rattles a 90 lb speaker off the wall and kills him mid-sentence. His automations keep running his life for 194 days: they skip standups, merge 17k PRs, promote him to CEO and auto-reply to his grieving mom.

## Tone mode

Deadpan dark comedy. Loom-demo parody plus a setup/payoff death. Clay-style characters keep the gore cute. Other tone recipes: [story.md](../story.md).

## Beat sheet

| Seconds | Beat | Rule shown |
|---|---|---|
| 0.0-3.9 | "Hey guys, quick demo": desktop, app, webcam, Slack; a huge speaker hangs over his chair | **Disguise**: a dull Loom demo |
| 3.8-16.4 | Automations list of 7 rows; VO "plays a chime at 2:15"; wall clock 2:14; Slack "famous last words" | **Plant**: object, text and VO |
| 16.4-18.3 | Chime fires, bass rumble, speaker falls, hard cut on impact; VO cut mid-word | Twist at ~17% of runtime |
| 18.3-35.0 | ~17 s near silence; Slack keeps asking "greg?"; excuse automation types for him | **Breath**: dead air after the shock |
| 35.0-49.6 | Playlist automation starts the music; CI bot merges PRs "treating silence as approval" | **Music cue**: a feature starts the score |
| 50.1-83.9 | Time-skip montage on 808 drops: promotion, counters, news clip, decay in the webcam | **Accelerate**: numbers climb |
| 84.2-94.6 | Music muffled; mom texts answered "Doing great"; auto-reply "i'm deep in a refactor" | **Whiplash**: gut-punch before brand |
| 94.67-98.2 | Cut to black, wordmark, subtitle fades in on the beat | Brand beat |
| 98.2-105.8 | Brand-free music-video stinger, ends mid-beat | Rewatch bait |

## Visual design

Fixed layout for 0-94.6 s. The data story lives in a desktop slot, the human story in a fixed webcam box.

| Element | Rect (px) |
|---|---|
| Menu bar (app name changes per scene) | y0-20 |
| Product window, always visible | x12-543, y32-357 |
| Webcam box, ~8 px radius, REC counter bottom-left | x10-543, y367-708 |
| Right app slot (Slack, music, terminal, GitHub, calendar, X, Messages) | x556-1268, y30-708 |

| Use | Hex |
|---|---|
| Wallpaper, top to bottom | #1b133c to #133040 |
| Menu bar / product window | #231546 / #161616 |
| Slack bg / rail | #14191c / #080a16 |
| Terminal bg | #040809 |
| "Merged" purple | #8349db |
| Logo card | #010101 bg, #ffffff mark |

Type: SF Pro in app UI; monospace in the terminal. Wordmark in a blocky pixel font ~350 px wide; subtitle lowercase monospace ~14 px, #9a9a9a, 0.4em tracking. No burned captions.

Camera: virtual camera on the desktop layer only. Push-in ~1.33x, ease-out 0.5-0.6 s, at 26.9, 45.2, 62.3, 69.8; pull-out on the same curve. The webcam box never scales.

Webcam storytelling: one locked framing. Clock, light and decay change instead (blood, skeleton hands, pigeons, cobwebs, overgrown plant). Rules for aspect variants: [design.md](../design.md).

## Sound-to-motion map

| t (s) | On-screen event | Sound | Level |
|---|---|---|---|
| 16.41 | Chime row fires, clock 2:15 | Pure tone ~1.6/2.8 kHz, long ring | clear |
| 16.6-18.6 | Speaker vibrates, tilts | 64 Hz drone, centroid 1.5 to 5 kHz | rms -19 to -11 dB |
| 18.17-18.37 | Speaker lands; cut at 18.30 | Broadband crash, loudest moment | rms -7 dB |
| 18.7-35 | Dead air | Room hum 128-256 Hz | ~-60 dB |
| 20.90-21.50 | "Standup is starting" | Four rising two-tone notes, 0.2 s apart | mid |
| 22.15 | New Slack message | 11.6 kHz tick plus three 1.21 kHz pips, 130 ms apart | mid |
| 25.23 | Automation fires | Bright multi-harmonic ding: the product signature | mid |
| 27.13-29.51 | Auto-typing | ~30 clicks, ~20/s | low |
| 29.71 | Message posts | ~580 Hz pop | low |
| 35.05 | "Playing on Big Speaker" | Kick, music starts | LUFS -22.8 |
| 50.13 | First VHS time-skip | 808 boom, 67 Hz pitch-down tail | full |
| 70.0-75.2 | Podcast clip plays | VO; music ducks ~5 dB | duck |
| 94.62-94.75 | Before logo | 130 ms total dropout | silence |
| 94.79 | Logo on black | Full-band slam, strongest onset in the file | peak |

Before the music, every UI event has its own designed sound. After it, UI pops and cuts snap to the beat grid and 808s act as transition hits. No whooshes on zooms.

## Music and mix

| Span (s) | Loudness | State |
|---|---|---|
| 0-17 | -16.9 LUFS | VO only |
| 18.6-35 | -28.3 LUFS | near silence plus UI sounds |
| 50.1-85 | -14.3 LUFS, TP -2.2 | full track, 129 BPM |
| 85-94.6 | -23.7 LUFS | muffled, rolloff ~6.5 kHz |
| 94.6-105.7 | -15.9 LUFS | stinger |

Whole film: -15.9 LUFS integrated, LRA 15.6 LU (a wide range on purpose).

## How to rebuild

A rebuild path, not what Anomaly used.

- App desktop: [Remotion](https://github.com/remotion-dev/remotion), one desktop component with app slots fed by [timeline.json](../timeline.md). Zoom is `scale()` on the desktop layer only.
- Ghost cursor: SVG on a bezier path, `Easing.bezier(.4,0,.2,1)`, label pill 2 frames behind.
- Webcam states: one base plate, edited variants, 3-6 s image-to-video each ([ai-footage.md](../ai-footage.md)). Without footage: still plus light flicker; the glitch hides state changes.
- VHS skip: [ffmpeg](https://ffmpeg.org) `rgbashift` plus `noise`, or a canvas shader.
- Voice and sounds: [ElevenLabs](https://elevenlabs.io) for the VO; check word times with [whisper.cpp](https://github.com/ggml-org/whisper.cpp) so the cut lands on the last word. See [voice.md](../voice.md), [sound.md](../sound.md). Install: [setup.md](../setup.md).

## Steal this

1. Open as a boring demo; break it at 15-20% of runtime.
2. Plant each payoff three ways in the first 15 s; fire it within 3 s of the last plant.
3. Make each feature a row that fires a gag later; show its counter climb ("Run #1" to "Run #2,473").
4. Zoom only the desktop layer, ~1.33x, ease-out ~0.5 s.
5. After the shock go near silent; let only diegetic sounds play.
6. Give the product action one repeated sound so viewers learn it by the second use.
7. Let a feature start the music; put time-skips on 808 hits.
8. Drop to one emotional low (muffle the music ~9 LU) before the brand; then a 130 ms dropout and a slam on the logo.

Done when: a new film reuses the three-way plant and the dead-air-after-shock pattern with its own times.
