# Spaceman

Anomaly launch film for Spaceman, a macOS window tiler with numbered workspaces. 115.3 s, 1152x720 (16:10), 30 fps.

Use it to study: **Disguise**, **Plant**, **Deadpan**, **Diegetic**, **Sync**, **Breath**, **Whiplash**.

## Logline

A calm man tells a detective how a window tiler changed his life. He gave each neighbour a workspace. Then he moved them, one by one, to workspace 7, the cellar.

## Tone mode

Deadpan horror and black comedy in an interrogation-tape confession. The narrator never raises his voice. The jokes sit in the gap between calm words and the screen ("one or two more" cameras is 14). Other tone recipes: [story.md](../story.md).

## Beat sheet

| Seconds | Beat | Rule shown |
|---|---|---|
| 0.0-5.5 | Tape click, 5.5 s of room tone, dark home office, monitor wakes, a drill on the desk | **Disguise**: a confession tape; **Plant**: the drill |
| 5.5-14 | "A year ago I had forty windows open." Camera flies into the screen | Feature as problem |
| 14-29 | Tiling snap at 14.5; workspace pill appears on the word "workspaces" | **Sync**: VO noun to UI event |
| 29-39 | Rules and float; a front-door camera tiles in, then floats | **Plot engine**: camera feature seeds the crime |
| 39-48.9 | "I bought one or two more": order page says 14 | **Deadpan**: understatement |
| 48.9-58 | "Alan is four. Juliana is five. Dax is six." Montage of workspaces 4/5/6 | **Accelerate**: shots 0.5 s to 0.13 s |
| 58-76 | Hedge photos (4,812); the last photo shows Dax staring back | **Diegetic**: clues in UI |
| 76-88 | "I'd kept seven empty": plastic sheeting order, March and June calendar entries | **Plant**: slot 7 |
| 88-97 | 8.6 s hold; "Where is Dax now?" "On seven." | **Breath**: stop the cuts |
| 97-110.5 | Cellar cam: three bodies side by side; tagline returns word for word; 13.5 s static hold | Payoff of the **Plant** |
| 110.5-111.3 | Smash cut to black, 0.75 s | **Breath** |
| 111.3-115.3 | End card, confetti, child "Yay!", then 2 s silence | **Whiplash** |

The tagline "side by side, nothing on top of anything else, they stay just where you put them" is said at 16-21 s as a feature and at 98-104 s as the confession.

## Visual design

| Asset | Look |
|---|---|
| 3D room, 0-6.3 s | Night, cool blue light through blinds, warm amber lamp pool; real parallax |
| Recreated macOS desktop, 6.3-97 s | Peach/mauve dune wallpaper; Notes, Safari, Messages, Calendar, Photos; fake apps and `.example` domains |
| CCTV | Grainy, green-gray tint; white monospace caps `FRONT DOOR`, timestamp, red `REC`, `LIVE`, `ZOOM 3.6x` |
| End card | Near-black gradient #0d0d10 to #1a1a1f; icon tile ~80 px; name 34 px white; tagline 14 px #8a8a8f; URL capsule #2a2a2e |

Palette: desktop neutrals #e9e4df, dunes #c8a08a. The grade cools and darkens from ~68 s. Cellar highlights #9fa8b8. Accent: success green #34c759.

Type: SF Pro in UI. CCTV overlay in a pixel monospace (VT323-like). Sticky note in a marker font on #f3e38a. No subtitles, no titles: notes, order pages, calendars and the menu-bar clock carry all text. The clock runs Nov 25 to Nov 20 of the next year: one year, never said aloud.

Layout: bottom-center workspace pill, dark capsule #1c1c1e at ~85%, ~44 px tall, numbers 1-7. Left chip shows pressed keys. Tiles use ~8 px gaps and ~10 px radius.

Camera: the screen is shot by a virtual camera (edge blur, vignette, light grade). Ease-in dolly into the monitor 0-6.3 s, then nearly static.

## Sound-to-motion map

| t (s) | On-screen event | Sound | Level |
|---|---|---|---|
| 0.06 | Film starts | Tape recorder click | quiet |
| 0.50 | Monitor wakes | Soft click | quiet |
| 11.97-13.12 | URL typed | ~12 key clicks, ~9/s | Foley |
| 14.58 | Click install, tiles snap | Mouse down and up | Foley |
| 23.26 | Workspace pill appears | Soft pop | Foley |
| 27.16-28.42 | Shortcut moves a window | Four key clicks | Foley |
| 40.6 | Cut to night CCTV | Drone enters, A2 ~108.4 Hz plus octave | 10-15 dB under VO |
| 48.99-52.84 | Neighbour workspaces build | Click per window | Foley |
| 55.20-58.05 | Montage | Ten key clicks, gaps 0.5 s to 0.15 s; one click per cut | Foley |
| ~57 | Montage | Drone drops a semitone to G#2 ~104 Hz | under VO |
| 84-88 | Transitions between neighbours | High tonal swell | rising |
| 97.0 | Cellar reveal | None: VO lands on the cut | - |
| 104-110.53 | Static cellar hold | White-noise riser with rising harmonics, hard stop on the cut | peak |
| 111.32 | End card | Confetti cannon, "Yay!", falling whistle | stock |

Foley sits at -55 to -70 dB in the band above 10.8 kHz: real-world clicks, no cartoon whooshes.

## Music and mix

| Item | Value |
|---|---|
| Music | None for 0-40.6 s (about 35% of runtime); one drone from the first wrong note; no ducking automation |
| Narrator | Male, very low (f0 80-90 Hz), British, ~130 wpm, 2-3 s gaps; band-limited ~10 kHz on a room-tone bed at ~-43 dB |
| Detective | Female, ~14 dB quieter (-33 vs -19 dBFS rms), off-mic; two lines |
| Loudness | -16.8 LUFS integrated, LRA 10.5 LU |

## How to rebuild

A rebuild path, not what Anomaly used.

- Desktop and workspaces: [Remotion](https://github.com/remotion-dev/remotion) components; window x/y/w/h as springs (damping ~20-26). See [ui-recreation.md](../ui-recreation.md).
- Opening room: render a still with [Baku](https://github.com/anomalyco/baku) or an image model, then Remotion push-in and crossfade when the screen fills the frame ([3d.md](../3d.md)).
- CCTV: AI footage plus an HTML overlay; 1 Hz REC blink; zoom as CSS scale with `image-rendering: pixelated`.
- Voices: [ElevenLabs](https://elevenlabs.io) per line; detective at -14 dB with a reverb send; low-pass VO at ~10 kHz.
- Drone and riser: [ffmpeg](https://ffmpeg.org) `sine` 108.4 Hz plus 216.8 Hz; riser from `anoisesrc` with an `afade` curve. See [sound.md](../sound.md). Install: [setup.md](../setup.md).

## Steal this

1. Wrap the feature list in a genre the viewer knows; one feature per plot beat.
2. Say the tagline as a pitch, then return it word for word as the twist.
3. Keep the voice slow and flat; the screen does the comedy and the horror.
4. Hide jokes and clues in notes, tabs, order pages and calendars; no titles.
5. Tell time with the menu-bar clock, never with narration.
6. Land the VO noun on the UI event within ~0.2 s.
7. In a montage, one click per cut, clicks speeding up.
8. Build tension by stopping the cuts: 8-13 s holds, a riser, then 0.75 s of black.

Done when: a new film applies the twice-said tagline and the stopped-cuts hold with its own times.
