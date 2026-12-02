# Motion

How things move in [Remotion](https://github.com/remotion-dev/remotion): durations, easing, the cursor, zoom, transitions and pacing. Every motion is an event in `timeline.json` ([timeline.md](timeline.md)); its `t` is the frame where the motion peaks or settles.

## Durations

| Motion | Duration | Frames @30 | Feel | Seen in |
|---|---|---|---|---|
| Pop in (tile, message, notification) | 100–200 ms | 3–6 | ease-out, slight overshoot | hex-meetings tiles; opencode messages ~130 ms |
| Slide in (pill, panel, window) | 200–400 ms | 6–12 | ease-out | hex-meetings pill 0.2 s, agent window 0.4 s |
| Shape morph (pill → recorder) | 200–300 ms | 6–9 | spring | hex-meetings 5.4–5.7 s |
| Stamp | ~100 ms, scale 1.3 → 1.0, slight rotate | 3 | snap | tabman "WRONG APP!!" 6.1 s |
| Title slam | settles in ~100 ms, motion blur, skew | 3 | overshoot | tabman 3.03 s |
| Tile snap (all windows to a grid at once) | ~1.0 s | 30 | ease-out, fast start | spaceman 14.5–15.6 s |
| Grid reflow (a window joins) | ~0.4 s | 12 | ease-out | spaceman 16.6 s |
| Window → floating PiP | ~0.5 s | 15 | ease-in-out | spaceman 36.0 s |
| Staggered build | 0.1–0.15 s apart, ~1 s total | 3–5 apart | pop | spaceman 48.9 s |
| People joining a call | 0.4–0.5 s apart | 12–15 apart | pop | hex-meetings 1.6–3.1 s |
| App swap in one slot | 100–130 ms crossfade, no scale | 3–4 | near-instant | opencode 32.77 s |
| Push-in / pull-out | 0.4–0.6 s to ~1.33× | 12–18 | ease-out | opencode 26.9 s |
| Count-up | 2–2.5 s | 60–75 | accelerating | opencode 55.5 s |
| Agent typing | ~20 keys/s | | robotic, even | opencode 27.1 s |
| Human typing | ~9 keys/s | | uneven | spaceman 12 s |
| Shockwave ring | ~0.5 s | 15 | ease-out | tabman 19.9 s |
| End-card stagger | ~300 ms apart | 9 apart | fade | tabman 31.4 s |
| Confetti | ~0.4 s burst, ~3 s fall | | | spaceman 111.3 s |
| Dolly into a monitor | ~6 s | 180 | ease-in, slow then fast | spaceman 0–6.3 s |

Detail per moment: [references/](references/).

## Easing

| Use | Remotion |
|---|---|
| Cursor, zoom, slides | `interpolate(..., { easing: Easing.bezier(0.4, 0, 0.2, 1) })` |
| Arrivals (pop, slide in) | `Easing.out(Easing.cubic)` |
| Layout moves, tile snap, zoom, no bounce | `spring({ frame, fps, config: { damping: 200 }, durationInFrames })` |
| Windows settling with a tiny overshoot | `config: { damping: 20 }` to `{ damping: 26 }` |
| Slams, stamps, one visible bounce | default `config` (damping 10) with `durationInFrames: 3`–`6` |

Pin each spring's length with `durationInFrames` so it matches the table. Start it before the event so it settles on `t`:

```tsx
const frame = useCurrentFrame();
const { fps } = useVideoConfig();
const len = 9;
const p = spring({ frame: frame - (toFrame(e.t) - len), fps, durationInFrames: len, config: { damping: 200 } });
```

API: [spring()](https://www.remotion.dev/docs/spring), [Easing](https://www.remotion.dev/docs/easing).

## Cursor

Draw the cursor as an SVG layer, so its path and clicks follow the timeline.

- Move along a quadratic bezier, not a straight line. Bend the control point off the straight path.
- Short hops: 12–20 frames with `Easing.bezier(0.4, 0, 0.2, 1)` and a small overshoot. Long glides: 0.6–1 s.
- Click: scale to 0.85 over 4 frames, then back, plus a ripple. The click frame is the event `t`; the click sound sits on it.
- A cursor that moves by itself (an agent at work) gets a label pill with the agent's name that trails by 2 frames.
- In 9:16, draw the cursor 1.5–2× bigger and shorten the hops ([design.md](design.md#aspects)).

```ts
const bez = (a: number, c: number, b: number, p: number) => (1 - p) ** 2 * a + 2 * (1 - p) * p * c + p ** 2 * b;
```

## Zoom and pan on UI

- Wrap the desktop in one layer and animate `transform: scale()` with `transformOrigin` on the target.
- Push in ~1.33× over 0.4–0.6 s, ease-out. Pull out on the same curve. Zoom up to ~2× when UI text must reach a readable size.
- Zoom the desktop layer only. A webcam PiP or HUD on top stays still: that sells "screen recording".
- A zoom is silent. Give the sound to the event the zoom reveals.

```tsx
const z = interpolate(frame, [start, start + 15], [1, 1.33], {
  easing: Easing.bezier(0.4, 0, 0.2, 1), extrapolateLeft: "clamp", extrapolateRight: "clamp",
});
<AbsoluteFill style={{ transform: `scale(${z})`, transformOrigin: `${tx}px ${ty}px` }}>{desktop}</AbsoluteFill>
```

## Transitions

| Transition | Use for | Build | Seen in |
|---|---|---|---|
| Hard cut on impact | A collision, a fall, a slam | Cut on the exact frame the object hits. No squash: the aftermath is the punchline. The sound leads the picture by 100–170 ms. | opencode 18.30 s |
| Pre-hit black | Before a title slam | 0.2 s of black with a low boom, then the slam. | tabman 2.8 → 3.03 s |
| Smash to black | The **Breath** before the card | Picture and sound cut on the same frame. Hold 0.75–1.5 s. | hex-meetings 90.73 s, spaceman 110.53 s |
| VHS fast-forward | A time skip | 0.4–0.6 s of rolling tear bands, RGB shift and noise; the locked shot flickers between light states; mono OSD `FF ▶▶ +2 · JUL 2`. Land it on a beat hit. | opencode 50.07 s |
| RGB-split glitch | Something breaks or is deleted | ~0.2 s band of pink/cyan horizontal slices, then the new state. | hex-meetings 41.7 s |
| Datamosh smear | One feed item turns into another | ~0.3 s of vertical pixel streaks. | opencode 80.4 s |
| Tab swap | Changing what a window shows | Instant page swap inside the window; the rest of the frame stays. | hex-meetings 43.0 s |
| Workspace switch | Showing many states fast | Hard cut, plus the indicator pill slides to the new number. | tabman 22.87 s |
| Flicker cuts | Unease, a first wrong note | 3–4 hard cuts 0.07–0.6 s apart between two states. | spaceman 39.5–40.7 s |
| Light streak | A reveal out of black | A thin horizontal line of light, then the cut. | tabman 17.5 s |
| Dolly into the screen | Entering the computer from a 3D room | Push into the monitor; cut to the flat desktop when the screen fills the frame. | spaceman 0–6.3 s |

The VHS look as an [ffmpeg](https://ffmpeg.org) pass on the rendered file, limited to the skip span (this command was run on a test pattern):

```bash
S='X+40*gt(mod(Y+N*23\,90)\,70)'; E="enable='between(t,50.07,50.67)'"
ffmpeg -i in.mp4 -vf "format=gbrp,geq=r='r($S,Y)':g='g($S,Y)':b='b($S,Y)':$E,rgbashift=rh=-8:bh=8:$E,noise=alls=40:allf=t:$E,format=yuv420p" -c:a copy out.mp4
```

Draw the OSD text in Remotion, not in ffmpeg. For a plain crossfade or wipe, use [`@remotion/transitions`](https://www.remotion.dev/docs/transitions); keep them rare.

## Locked frame

Hold the camera still and let windows, objects and text be the actors. A change reads at once against a fixed shot. Hex-meetings runs 0–90.7 s as one take with no camera move; opencode keeps its layout fixed for 94.6 s and the webcam framing never changes, so the decay in it reads instantly.

Move the camera only with intent: a push-in to show a detail, a dolly to enter the world, a slow pull-back to reveal scale.

## Accelerate

Shrink the gaps between events as the peak nears. Tabman's sparks go from 0.33 s to 0.13 s apart; its workspace switches from 1.2 s to 0.3 s. Spaceman's montage clicks go from 0.5 s to 0.15 s.

Generate the times, then write them into `timeline.json`. Each gap is `ratio` times the one before:

```ts
const accelerate = (start: number, firstGap: number, ratio: number, n: number) =>
  Array.from({ length: n }, (_, i) => start + (firstGap * (1 - ratio ** i)) / (1 - ratio));

accelerate(9.45, 0.33, 0.9, 11); // last gap ≈ 0.13 s, like the tabman sparks
```

Stop at ~0.13 s (4 frames at 30 fps), the shortest gap in the references. One sound per event, so the sound rate climbs with the picture.

## Breath

Put black and silence right before the turn or the end card.

| Breath | Length | Seen in |
|---|---|---|
| Black between two worlds | ~0.9 s | tabman 16.8–17.7 s |
| Black before the card | 0.75–1.5 s | spaceman 0.75 s, hex-meetings 1.52 s |
| Dropout before a slam | 100–150 ms | opencode 130 ms at 94.62 s |
| Gap after a title | ~0.3 s | tabman 4.3–4.6 s |
| Still hold at the reveal | 8–13 s, no cuts | spaceman 88–110 s |

Write each one as an `fx` entry of kind `silence` in `timeline.json` so the mix and the check see it ([mix.md](mix.md)).

## Pacing

| Stretch | Rate | Seen in |
|---|---|---|
| Dense setup | one UI event every 1–1.5 s | hex-meetings 0–11 s |
| Whole locked-frame film | about one event every 2.2 s | hex-meetings, ~40 events in 90 s |
| Fast UI shots | a state change every 0.1–1.2 s | tabman 4.5–12.6 s |
| Films that cut | 3.1–3.4 s average shot | spaceman, tabman |
| Dead air after a shock | up to ~17 s, while the UI keeps moving | opencode 18.3–35 s |
| Talky stretch | calm, events every 3–5 s | hex-meetings 11–24 s |

Tension comes from stopping: fast cuts, then a long still hold. Sync each VO noun to its UI event within ~0.2 s. Once music plays, snap events to its beat ([sound.md](sound.md)).

## Done when

- Every motion in `script.md` has an event in `timeline.json`, and its spring or easing settles on `t`.
- Every transition used is from the table above or named in the script with a reason.
- Event gaps shrink toward the peak, and the peak is followed by a **Breath** written as an `fx` silence.
- Stills at each beat, in every requested aspect, show the cursor target and zoom target inside the safe area.
