# Render

Picture and sound are built apart and joined at the end. [Remotion](https://github.com/remotion-dev/remotion) renders a silent video per aspect; `mix.ts` builds one `mix.wav` from `timeline.json`; [ffmpeg](https://ffmpeg.org) muxes them. One mix serves every aspect, because every aspect shares the same timeline.

## Pick the engine

| Engine | Use when | License |
|---|---|---|
| **Remotion** (default) | Almost always: React components, 3D via `@remotion/three` ([3d.md](3d.md)), stills, an agent skill set. | Source-available. Free for individuals and companies of up to 3 people; larger companies pay ($25 per seat per month for Creators). Check the [pricing page](https://www.remotion.dev/docs/license/pricing) and ask the user's headcount at the brief. |
| [HyperFrames](https://github.com/heygen-com/hyperframes) | Remotion's license does not fit, or the motion is [GSAP](https://gsap.com)-heavy. HTML + CSS + seekable animations, rendered by headless Chrome + ffmpeg. | Apache 2.0, no render fees. Young project: render one test scene before you commit to it. |
| [Motion Canvas](https://github.com/motion-canvas/motion-canvas) | Diagram and vector explainers with voice-over sync. | MIT. No built-in audio export: the mux step below covers that. |
| [Revideo](https://github.com/redotvideo/revideo) | A pure-code pipeline that calls `renderVideo()` headless. Motion Canvas fork. | MIT. Set `DISABLE_TELEMETRY=true`. |
| [Bloodshot](https://github.com/anomalyco/bloodshot) | The whole film is 3D or kinetic type on an Apple Silicon Mac, with no recreated app UI. Otherwise render single shots with it and place them in Remotion ([3d.md](3d.md#rung-3-bloodshot)). | MIT. Version 0.1.x, API breaks between versions. |

API detail for Remotion lives in the official [Remotion agent skills](https://www.remotion.dev/docs/ai/skills). Install them and every tool for this skill from [setup.md](setup.md).

## Commands

Run inside `video/remotion/`.

| Do | Command |
|---|---|
| Preview | `npx remotion studio` |
| One still | `npx remotion still Film-16x9 ../check/16x9/beat_7.3.png --frame=219` (frame = `t × fps`) |
| Fast draft | `npx remotion render Film-16x9 ../out/draft.mp4 --muted --scale=0.5` |
| Final, silent | `npx remotion render Film-16x9 ../out/silent-16x9.mp4 --muted --codec=h264 --pixel-format=yuv420p --crf=16` |
| 3D scenes | add `--gl=angle` |

Keep audio out of the Remotion render (`--muted`): the soundtrack is `mix.wav` ([timeline.md](timeline.md)).

## Mux

Run from `video/`.

```bash
ffmpeg -i out/silent-16x9.mp4 -i mix.wav -map 0:v:0 -map 1:a:0 \
  -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart out/final-16x9.mp4
```

- `-c:v copy` keeps the Remotion encode untouched. `yuv420p` comes from the render step: it is the pixel format iOS and browsers expect.
- `+faststart` moves the index to the front, so the file starts playing before it fully downloads.
- `mix.wav` is stereo 48 kHz. ffmpeg 9.1's built-in `aac` encoder was seen to stall on a mono 48 kHz voice file at 192k; stereo worked. If the mux stalls, add `-ac 2`, or on macOS use `-c:a aac_at`.

Then run `bun scripts/check.ts out/final-16x9.mp4 --timeline timeline.json` ([self-check.md](self-check.md)).

## Animatic

The animatic is the gate before any paid voice or footage. It plays at final length with placeholder pictures and scratch VO, so the user judges timing, not polish.

1. **Boards.** One picture per beat in `script.md`: a placeholder Remotion scene (`npx remotion still … --frame=<n>`), a screenshot, a sketch, or one cheap still. Save as `out/boards/b01.png`, `b02.png`, …
2. **Scratch VO.** Write a draft `timeline.json` with `duration`, `vo[]` and every voice at `tier: 0`. Then:
   ```bash
   bun scripts/tts.ts timeline.json --tier 0
   bun scripts/mix.ts timeline.json --out out/scratch.wav
   ```
3. **Board list.** `out/boards.txt`, one entry per beat with its length in seconds from `script.md`. Repeat the last `file` line once with no `duration`: the concat reader needs it to hold the last board.
   ```
   file 'boards/b01.png'
   duration 2.5
   file 'boards/b02.png'
   duration 1.5
   file 'boards/b02.png'
   ```
4. **Join.**
   ```bash
   ffmpeg -f concat -safe 0 -i out/boards.txt -i out/scratch.wav \
     -vf "fps=30,format=yuv420p" -c:v libx264 -c:a aac -b:a 192k \
     -shortest -movflags +faststart out/animatic.mp4
   ```

Once placeholder scenes exist in Remotion, a `--muted --scale=0.5` draft muxed with `scratch.wav` replaces steps 1, 3 and 4.

## Aspect variants

Register one composition per aspect. All share the same scene components, the same `fps` and the same duration, so one `mix.wav` fits all of them.

```tsx
const ASPECTS = { "16x9": [1920, 1080], "9x16": [1080, 1920], "1x1": [1080, 1080], "4x5": [1080, 1350] } as const;

export const Root = () => (
  <>
    {Object.entries(ASPECTS).map(([id, [width, height]]) => (
      <Composition key={id} id={`Film-${id}`} component={Film}
        width={width} height={height} fps={timeline.fps}
        durationInFrames={Math.round(timeline.duration * timeline.fps)} />
    ))}
  </>
);
```

Inside each scene, read `useVideoConfig()` and pick a layout for the shape. The layout rules and platform safe zones live in [design.md](design.md). Render and mux each requested aspect:

```bash
for a in 16x9 9x16 1x1 4x5; do
  npx remotion render Film-$a ../out/silent-$a.mp4 --muted
  ffmpeg -y -i ../out/silent-$a.mp4 -i ../mix.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart ../out/final-$a.mp4
done
```

**Fallback: zoom-crop.** Only when the user wants a quick variant and accepts soft text. It crops a 1080-tall slice from the 16:9 master and scales it up, so detail drops by ~1.8×. Move `x` to the active region.

```bash
ffmpeg -i out/final-16x9.mp4 -vf "crop=ih*9/16:ih:<x>:0,scale=1080:1920:flags=lanczos" \
  -c:v libx264 -crf 16 -pix_fmt yuv420p -c:a copy out/final-9x16-crop.mp4
```

Cover frame, ending line and phone text sizes for every variant: [`remotion-video`](../remotion-video/SKILL.md).

## GIF

For a README or a PR, one palette per clip keeps colors clean:

```bash
ffmpeg -i out/final-16x9.mp4 -vf "fps=15,scale=640:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128[p];[b][p]paletteuse=dither=bayer" -loop 0 out/final-16x9.gif
```

Cut the GIF to the one beat that sells the product (`-ss <start> -t <seconds>` before `-i`). A GIF has no sound, so pick a beat that reads silent.

## Manual grading

[DaVinci Resolve](https://www.blackmagicdesign.com/products/davinciresolve) is for a human doing a manual color grade, usually on AI footage. One report says its scripting API needs the paid Studio edition; check the installed edition before planning around it. Grade generated clips with one LUT in ffmpeg instead ([ai-footage.md](ai-footage.md)).

## Done when

- `out/animatic.mp4` exists, plays at final length, and the user approved it before any paid generation.
- Every requested aspect has `out/final-<aspect>.mp4`, rendered from its own composition (or marked as a zoom-crop fallback the user accepted).
- Each final file is H.264 `yuv420p` with AAC audio and `+faststart`, and its video and audio durations match `timeline.json` `duration`.
- The Remotion license fits the user's headcount, or another engine was picked.
