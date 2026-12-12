# Tabman vs Spaceman

Anomaly reply film for Spaceman, a macOS window tiler: one hotkey (`⌥1..4`) jumps to a tiled workspace. 34.05 s, 1280x720 (16:9), 60 fps.

Use it to study: **Disguise**, **Deadpan**, **Accelerate**, **Sync**, **Breath**, **Whiplash**. A 34 s model for a short reply film.

## Logline

A tweet asks "what if I'm more of a tabman?". The film answers as a fighting-game versus. Tabman suffers 47 keystrokes and is buried under windows. Spaceman fixes prod with one key.

## Tone mode

Versus parody plus slapstick comedy. The loser gets cartoon suffering; the winner stays calm and smug. Other tone recipes: [story.md](../story.md).

## Beat sheet

| Seconds | Beat | Rule shown |
|---|---|---|
| 0.0-3.0 | Recreated X post; cursor clicks the reply at 2.3 s | **Disguise**: the film is the reply |
| 3.0-4.5 | Title card "TABMAN vs. SPACEMAN" with `⌘ + tab` vs `⌥ 1` under the names | Whole pitch in one frame |
| 4.5-9.2 | Red desktop; "PROD IS DOWN"; Cmd-Tab overshoots; "WRONG APP!!" stamps; window pile; Mission Control | **Accelerate**: HUD counter 05 to 33 |
| 9.2-12.6 | 3D keyboard; Tab key sparks faster, then cracks | **Accelerate**: sparks 0.33 s to 0.13 s |
| 12.6-16.8 | Windows bury Tabman; VO "One terminal. 47 keystrokes." | Low point |
| 16.8-17.7 | Black, silence ~0.9 s, light streak at 17.5 | **Breath** |
| 17.7-21.0 | Spaceman holds a tray with one keycap; presses it; ring of light | Mood flip: red chaos to calm blue |
| 21.0-27.6 | Same alert; one key; "PROD RESTORED (0.4s)"; workspace switches speed up | **Sync**: one pop per switch; **Accelerate**: gaps 1.2 s to 0.3 s |
| 27.6-31.4 | Spaceman arms crossed; Tabman tumbles past in the background | **Whiplash**: visual gag |
| 31.4-34.0 | Black end card: icon, name, URL fade in 300 ms apart; chime at 32.3 | One call to action |

The same HUD format (keystrokes, wrong apps, overlap) runs in both halves: 47 vs 1 keystrokes, 6 vs 0 wrong apps.

## Visual design

| Use | Hex |
|---|---|
| Tweet and end card bg | #000000 to #030303 |
| Tabman desktop | #5a0011 to #4d050b |
| Tabman accent | #c10f30, glow ~#ff2a40 |
| "RIGHT THERE!!" arrow | #3dff6e |
| Mission Control bg | #1a0507 |
| Spaceman desktop | #171644 to #0e1c37 |
| HUD text | #65a69a |
| Success green | #4bffa7 |
| App window bg | #181c20 |

Type: SF Pro UI. HUD in letter-spaced monospace caps inside a rounded pill with a 1 px colored border. Shout text in a heavy rounded sans, caps, red with glow; stamps have a 3 px border, rotated ~-6°. "TABMAN" in heavy skewed italic with chromatic offset; "SPACEMAN" in clean wide sans with a silver gradient.

Layout: top-left HUD pill, top-right alert toast, center-top workspace pill `1 2 3 4` (Spaceman only), bottom-left keycap overlay with the pressed key lit red. For a 9:16 version, stack the HUD and keycaps: [design.md](../design.md).

Assets: recreated tweet card (1 px border, ~16 px radius); recreated macOS UI; 3D keyboard macro with sparks and fracture; two toy-like characters; a window pile; a starfield with panels that reuse the 2D UI as textures. Camera: locked for UI; slow push-in on the keyboard; static wide at the end.

## Sound-to-motion map

| t (s) | On-screen event | Sound | Level |
|---|---|---|---|
| 2.30 | Cursor clicks reply | Click plus ~78 Hz sub sweep, noise swell to 4.3 | rising |
| 2.86 | Cut to black | Big low boom, leads the picture by ~170 ms | peak low |
| 3.03 | TABMAN slams in | Impact plus VO; loudest point | rms -10 dB |
| 3.66 | SPACEMAN slides in | Bright high shimmer | high band |
| 4.30-4.60 | End of title | 0.33 s silence before the UI | gap |
| 4.75-6.02 | Cmd-Tab steps | ~10 key clicks, 0.12 s apart | Foley |
| 6.35-7.24 | Second Cmd-Tab run | ~11 clicks, 0.09 s apart (faster) | Foley |
| 7.40 | "WRONG AGAIN!!" stamp | Pure low thud, no highs | low |
| 7.8-9.1 | Windows explode into a pile | Noise swell plus rising tone, then crash | swell |
| 9.45-11.65 | Spark bursts on the Tab key | Zap per burst, gaps 0.33 s to 0.13 s | lows 36 to 42 dB |
| 11.4-12.5 | Keycap shatters | Harmonic whine, 1-3 kHz | rising |
| 16.3-17.5 | Black | Near silence | silence |
| 17.50 | Light streak, Spaceman | Tonal onset ~294 Hz, pad and sub enter | soft |
| 22.92-27.45 | Seven workspace switches | One bright pop each, brighter than the beat clicks | mid |
| 31.40 | Hard cut to end card | Everything stops | silence |
| 32.30 | URL finishes fading in | Bell chime ~587 Hz, 1.2 s decay | soft |

## Music and mix

| Item | Value |
|---|---|
| Tabman bed, 4.6-16.0 s | Loud, dense, centroid ~2.4 kHz; rising pitch sweep 5-9 s; heaviest 12.6-16.0 s at rms ~-13 dB |
| Spaceman bed, 17.6-31.4 s | Sub drone, airy pad, plucked arpeggio ~108 BPM; rms ~-20 dB (~7 dB below the Tabman bed) |
| Switch between beds | Hard silence 16.3-17.5 s, no crossfade |
| VO | Four lines, 14 words, dry male narrator: "Meet Tabman." / "One terminal. 47 keystrokes." / "Now meet Spaceman." / "One key. Every workspace." |
| Loudness | -15.2 LUFS integrated, LRA 8.5 LU |

## How to rebuild

A rebuild path, not what Anomaly used.

- UI, HUD, stamps, counters: [Remotion](https://github.com/remotion-dev/remotion) with `spring()` slams and counters from [timeline.json](../timeline.md).
- Window avalanche: per-window spring with seeded random rotation under a `perspective` parent.
- 3D scenes: panels as textures with [@remotion/three](https://www.remotion.dev/docs/three) and [three.js](https://github.com/mrdoob/three.js), or [Baku](https://github.com/anomalyco/baku) (Blender) for the keyboard macro ([3d.md](../3d.md)). Keep it under 3.5 s.
- Ring and streak: SVG ellipse with blur and `mix-blend-mode: screen`.
- VO and sounds: [ElevenLabs](https://elevenlabs.io); one sound per event from the timeline, impacts leading the picture by 100-170 ms. See [sound.md](../sound.md), [mix.md](../mix.md). Install: [setup.md](../setup.md).

## Steal this

1. Open on the tweet you answer: recreate it, click reply, cut to the answer.
2. Personify the old way and the new way as two characters; the old one suffers.
3. Put each hotkey under its name on the title card.
4. Reuse one HUD in both halves so the numbers compare themselves.
5. Shrink event gaps as tension rises (0.33 to 0.13 s sparks; 1.2 to 0.3 s switches).
6. Flip mood with ~1 s of black and no sound.
7. Use two color worlds: hot red for the problem, navy plus mint for the product.
8. Hide callbacks for rewatch: a reply to the original poster inside the demo, the HUD being designed in Figma.

Done when: a new reply film uses one HUD, two color worlds and a sub-1-second black beat.
