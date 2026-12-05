# Timeline

`timeline.json` is the single source of truth for when things happen. Picture, sound and checks all read it, so a change in one place moves everything together. Times are seconds on the output timeline, never frames.

## Schema

```json
{
  "fps": 30,
  "width": 1920,
  "height": 1080,
  "duration": 34.0,
  "events": [
    { "t": 2.30, "id": "reply-click", "kind": "click", "x": 1210, "y": 640, "sfx": "click", "gain": -18 },
    { "t": 3.03, "id": "title-slam", "kind": "slam", "sfx": "thump", "lead": 0.12, "gain": -6 },
    { "t": 9.80, "id": "sparks", "kind": "impact", "sfx": "glitch", "pan": -0.3 }
  ],
  "vo": [
    { "id": "vo_01", "t": 0.60, "voice": "narrator", "text": "Meet Tabman.", "file": "vo/vo_01.wav" }
  ],
  "voices": {
    "narrator": { "tier": 2, "voiceId": "JBFqnCBsd6RMkjVDRZzb", "model": "eleven_v3" },
    "draft": { "tier": 1, "engine": "qwen3", "voiceId": "ryan", "instruct": "Calm, close-mic male narrator, slow, slightly amused" }
  },
  "music": [
    { "file": "music/bed.wav", "in": 4.6, "out": 16.3, "offset": 0, "gain": -14, "duck": true, "fadeIn": 0, "fadeOut": 0 }
  ],
  "fx": [
    { "kind": "muffle", "from": 84.2, "to": 94.6, "gain": -9 },
    { "kind": "silence", "from": 16.8, "to": 17.7 }
  ]
}
```

| Field | Meaning |
|---|---|
| `events[].t` | When the visual peaks: the click lands, the window finishes opening, the object hits. |
| `events[].id` | Optional name. `check.ts` rows and Remotion keys use it; scene code looks up per-event content by it. |
| `events[].kind` | Free label for the motion (`click`, `open`, `swipe`, `type`, `impact`, `slam`, `cut`…). [Remotion](https://github.com/remotion-dev/remotion) code switches on it. |
| `events[].sfx` | Sound name. Resolves to `sfx/<name>.wav`, or picks among `sfx/<name>_1.wav`, `_2`, `_3` per event. Omit for silent motion. |
| `events[].lead` | Seconds the sound starts before `t`. Whooshes and impacts read better early: 0.07–0.17 s. Default 0. |
| `events[].gain` | dB applied to the sound. Default −12. |
| `events[].pan` / `x`, `y` | `pan`: stereo position −1…1. `x`, `y`: pixel position of the event (cursor target). If only `x` is set, pan = `(x / width − 0.5) × 1.2`, clamped to ±0.6. |
| `vo[]` | One entry per spoken line. `file` is filled by `tts.ts`; `t` is when the line starts. |
| `voices` | Voice per character: `tier` 0 (`say`), 1 (local mlx-audio), 2 (ElevenLabs), and its `voiceId`. Tier 1 `engine`: `kokoro` (default) or `qwen3`; `instruct` is the Qwen3-TTS delivery prompt. `model` overrides the mlx model (tier 1) or the ElevenLabs model (tier 2). Engines: [voice.md](voice.md). |
| `music[]` | `in`/`out` on the output timeline, `offset` into the source file, `duck` under VO, fades in seconds. `fadeOut: 0` is a hard stop. |
| `fx[]` | Whole-mix effects over a span: `muffle` (low-pass ~6 kHz plus `gain`), `silence` (hard mute, for **Breath**). |

## Done when

- Every beat in `script.md` has at least one event with its `t`.
- Every `sfx` name resolves to a file in `sfx/`.
- Every VO line has a `file` and its duration fits before the next line starts.
- `duration` equals the Remotion composition length in seconds.

## In Remotion

Import the JSON and convert seconds to frames in one place. From `video/remotion/src/` the file is two folders up:

```tsx
import timeline from "../../timeline.json";
const toFrame = (t: number) => Math.round(t * timeline.fps);

export const Events = () => (
  <>
    {timeline.events.map((e) => (
      <Sequence key={e.id ?? e.t} from={toFrame(e.t)} durationInFrames={toFrame(1)}>
        <EventVisual event={e} />
      </Sequence>
    ))}
  </>
);
```

Animate toward the event: a window that "opens at `t`" starts its spring a few frames before `t` so it settles on `t`. Keep the audio out of Remotion: `mix.ts` builds the full soundtrack and the render step muxes it ([render.md](render.md)). One mix, one source, no drift between Remotion `<Audio>` tags and the timeline.
