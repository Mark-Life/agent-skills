# Hex Meetings

Anomaly launch film for Hex Meetings. 95.7 s, 1280x720 (16:9), 60 fps. Hex Meetings records a call and hands the live transcript to a coding agent.

Use it to study: **Plot engine**, **Literal**, **Locked frame**, **Diegetic**, **Music cue**, **Breath**.

## Logline

In a Q4 sync a lead asks for "zero latency between product and engineering". The agent takes every corporate metaphor literally. It deletes Jira and Slack, removes the walls between video tiles, then fuses four colleagues into one 12-eyed flesh cube. "You" wear headphones and scroll X. The notes end on "Action items: Kill me (owner: Alex)".

## Tone mode

Corporate satire into body horror. Deadpan: nobody in the UI reacts, and the agent log reports the horror in calm product copy. Clean UI makes the gore funnier. Other tone recipes: [story.md](../story.md).

## Beat sheet

| Seconds | Beat | Rule shown |
|---|---|---|
| 0.0-1.3 | Notification "Q4 sync · Join" on a black desktop, ding, click | **Disguise**: a normal meeting app |
| 1.3-4.0 | Call window scales in, four colleagues pop in one by one | **Plant**: cast, car, "quick question" |
| 4.3-11.5 | Hex pill: Record, Copy agent prompt, paste into the agent, toggle Auto-approve | **Plot engine**: the real flow is the setup |
| 11.5-24 | Lead asks for "zero latency"; the agent quotes it; Alex presses Play | **Plant**: the wish; **Music cue** |
| 24-41 | Literal fixes: CI 4.5 days to 0.4 s, then `rm -rf jira slack linear` | **Literal**: rung 1 |
| 41.7-53 | Slack tab glitches to "Workspace deleted"; Alex opens another tab | **Deadpan**: no reaction |
| 53.9 | "Tear down the walls": tile borders and margins go to 0 | **Literal**: rung 2 |
| 55-70 | Veins, wet skin, green cables into heads | **Accelerate**: slow build |
| 70-76.7 | Eyes multiply; checklist "grafting optic nerves (12/12 preserved)" | **Accelerate**: peak density |
| 76.7-77.0 | Four heads slam into one cube "Them" | Climax: the one loud hit |
| 77.9-90.6 | Music stops at 80.0; "Any blockers?" "Nope, good chat." | **Music cue**: punchline stops it |
| 90.7-92.3 | Hard cut to black, 1.5 s of silence | **Breath** |
| 92.3-95.7 | End card: meeting notes with callbacks, [Download for Mac] | **Whiplash**: product output as end card |

## Visual design

One fixed 1280x720 desktop. No camera move in the whole film. Windows are the actors.

| Element | Box (px) |
|---|---|
| Hex pill (top-center notch, expands to dropdown) | x565-717, y14-46 |
| Call window, 2x2 tiles ~365x205 plus self-view | x30-790, y60-672 |
| Agent window with log and Auto-approve toggle | x800-1252, y60-672 |
| Browser (Slack, news, X), overlaps the agent window | x785-1260, y348-680 |

| Use | Hex |
|---|---|
| Desktop bg | #000302 |
| Window / tile / panel | #0c0e0e / #090b0b / #121414 |
| Join button, "Ready" pill | #49f991 |
| REC, traffic-light red | #e65565 |
| Person colors (rim light, name dot, log tag) | #daa574, #9dbbeb, #d989a4, #ada2e4 |
| Horror phase | blood #3d0505, vein bg #2b1316, cable glow #9fffd5 |
| Contrast pages (newspaper, light site) | #fff, cream serif |

Type: [Inter](https://github.com/rsms/inter)-like grotesk for UI at 10-13 px (720p). Monospace for logs, diffs, filenames. A serif newspaper for the duck gag. No captions, no title cards: all text is diegetic.

Assets: recreated app UI (call, pill, agent, browser, Slack, X, notes card). Glossy 3D heads with a colored rim light per person and an idle, talk and react loop each. Organic AI-looking clips for veins, merge and cables, composited over the call. Phone sizes for a 9:16 cut: [remotion-video](../../remotion-video/SKILL.md).

## Sound-to-motion map

| t (s) | On-screen event | Sound | Level |
|---|---|---|---|
| 0.26 | Notification appears | Sine ding ~1037 Hz, from silence | -21 dBFS |
| 1.27 | Click Join, window scales in | Click plus connect blip | -7 dBFS |
| 1.97-3.16 | Tiles pop in | Soft pop each, then the greeting | quiet |
| 4.41 | Hex pill drops, call dims | Soft whoosh/pop | low |
| 5.40 / 5.73 | Click Record / pill morphs | Click / two-partial chime | -6.8 / -4.7 dBFS |
| 8.50 | Agent window slides in | Whoosh plus low thump: the only window whoosh | -13 dB rms |
| 24.09 | Click Play | Click, then kick on beat 1 | -4.5 dBFS |
| 41.71 | Slack glitch to "Workspace deleted" | Digital zap | mid |
| 53.98 | Tile walls collapse | Low thud, 210-220 Hz | mid |
| 55-68 | Veins creep | Rising texture under music | HF -24 to -11 dB |
| 67.81 | Cables shoot into heads | Electric squelch | low |
| 76.6-77.4 | Four heads slam into the cube | Wet crunch, loudest peak of the film | -2.6 dBFS |
| 80.0 | Player freezes at 0:56 | Music hard stop | rms -33.6 dB |
| 90.73 | Hard cut to black | Total silence, 1.52 s | silence |
| 92.28 | End card fades up | Soft chime 1660 Hz | -18 dBFS |

Almost every cursor click has a sound. Only the first big window move gets a whoosh.

## Music and mix

| Item | Value |
|---|---|
| Music | Club track, ~115 BPM, 24.1-80.0 s; starts on a UI click |
| Beat strength | 0.44 to 0.75 over 68-76 s: the arrangement climbs with the gore |
| UI sounds | Peak -5 to -7 dBFS, under 200 ms, dry |
| Loudness | -16 LUFS integrated, LRA 4.1 LU |
| Ducking | None visible; the bed is moderate and voices stay clear |
| Voices | Five characters, one clean tone; one voice phone-filtered; a four-voice chorus for "Them" |

## How to rebuild

A rebuild path, not what Anomaly used.

- Desktop and windows: [Remotion](https://github.com/remotion-dev/remotion) with React components driven by an event array `{t, action}` from [timeline.md](../timeline.md).
- Heads: image model still per person, then image-to-video loops; or a [three.js](https://github.com/mrdoob/three.js) sphere with a mouth morph. See [ai-footage.md](../ai-footage.md), [3d.md](../3d.md).
- Voices: [ElevenLabs](https://elevenlabs.io) one voice per character. Phone voice: `highpass=f=300,lowpass=f=3400`. Chorus: `amix` of four voices with slight delay.
- Sounds and music cues: [sound.md](../sound.md), [mix.md](../mix.md). Install: [setup.md](../setup.md).

## Steal this

1. Lock the camera on a fake desktop; let windows open, slide and glitch instead of cutting.
2. Make the product's real workflow the plot engine; each escalation is one visible agent action with a believable diff.
3. Take jargon literally, one rung every ~10 s.
4. Run two tracks: chaos on the left, an oblivious "you" on the right.
5. Give each character one color (rim light, name dot, log tag) so a 2x2 grid reads at a glance.
6. Start the music from a UI click; kill it with a frozen player at the punchline.
7. Bookend with two chimes (1037 Hz ding, 1660 Hz end chime).
8. Make the end card the product's output, with callbacks to every running gag.

Done when: a new film copies one pattern above with its own beat table and sync map.
