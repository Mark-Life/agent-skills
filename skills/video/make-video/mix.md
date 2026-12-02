# Mix

One mix, one source. `mix.ts` builds the whole soundtrack from `timeline.json` in one [ffmpeg](https://ffmpeg.org) run, and the render step muxes it onto the picture ([render.md](render.md)). The VO is the anchor; everything else is set against it. Install tools from [setup.md](setup.md).

## What `mix.ts` does

```bash
bun scripts/mix.ts timeline.json --out mix.wav [--stems check/stems]
```

```
events (sfx/) ─ gain, pan, at t − lead ──────────┐
vo[] (vo/) ─ at t, 0 dB ──────────┬──────────────┼─ sum ─ fx spans ─ loudnorm ×2 ─ mix.wav
music[] ─ in/out, fades, gain ─ duck ◄── VO ─────┘
```

| Step | Value |
|---|---|
| SFX | `gain` per event, default −12 dB. Pan from `pan` or `x`. Repeats rotate `_1`…`_N` variants. |
| VO | Placed at `t`, 0 dB, no filters. |
| Music | Default `gain` −14 dB. `offset` into the file, `fadeIn`/`fadeOut` in seconds, `fadeOut: 0` is a hard stop. A track shorter than `out − in` ends early: loop it in the source file. |
| Duck | `sidechaincompress=threshold=0.03:ratio=8:attack=20:release=400` on each cue with `duck: true`, keyed by the VO bus. |
| `fx` `muffle` | `lowpass=f=6000` plus `gain` (use −9) on the **whole mix** in the span. |
| `fx` `silence` | Hard mute of the whole mix in the span. |
| Loudness | Two-pass `loudnorm`: I −14 LUFS, TP −1.5 dBTP, LRA 11. 48 kHz stereo, exactly `duration` seconds. |
| `--stems dir` | Writes `sfx.wav`, `vo.wav`, `music.wav` before fx and loudnorm, for inspection. |

A `muffle` span muffles the VO too. Place it where no line plays, or split the line out of the span.

## Prepare the VO lines

`mix.ts` plays VO as delivered, so level the lines first:

- Measure each line: `ffmpeg -hide_banner -nostats -i vo/vo_01.wav -af ebur128=peak=true:framelog=quiet -f null - 2>&1 | grep -E "I:|Peak:"`. `framelog=quiet` drops the per-frame lines that also contain `I:`.
- Match all lines to within 1 LU of each other with `volume=XdB`. Lines from different tiers or voices differ most.
- Optional cleanup per line: `-af "highpass=f=80,areverse,afade=t=in:d=0.04,areverse"` cuts rumble and fades the tail 40 ms against clicks.

- Set an absolute level too. Kokoro lines came out at −24.7 to −27.2 LUFS with peaks 18–21 dB above that, so the SFX gains in [sound.md](sound.md) drowned them. This chain brought them to −17.4 to −18.1 LUFS with peaks at −5.5 dBFS; tune `volume` per line:
  ```bash
  ffmpeg -i vo/vo_01.wav -af "acompressor=threshold=-24dB:ratio=3:attack=5:release=120:makeup=2,volume=7.7dB,alimiter=limit=0.5:attack=2:release=40:level=disabled" vo/vo_01.lev.wav
  ```
- Level after the last `tts.ts` run: a retake overwrites the leveled file.

Skip per-line `loudnorm` on short lines. On a 2 s TTS line it stopped at −19.9 LUFS for a −16 target: the true-peak cap held it back. The final two-pass `loudnorm` sets the absolute level.

## Levels

Measure on the final mix or on the stems.

| Layer | Target | Note |
|---|---|---|
| VO | The anchor, clear on every word | `check.ts` transcribes the final mix to prove it. |
| Music under VO | ~14 dB under the VO | The −14 dB default does this for a mastered track. |
| Music with no VO | As loud as the VO parts, or louder | opencode-automation: full-track section −14.3 LUFS, VO-only open −16.9 LUFS. |
| UI ticks, keys | −18 to −24 dB under the VO | Felt, not heard. |
| SFX peaks | −6 to −12 dBFS | hex-meetings UI sounds peak at −5 to −7 dBFS. |
| Climax hit | The only sound that touches the TP ceiling | hex-meetings: one impact at −2.6 dBFS, nothing else near it. |

Peak in a window: `ffmpeg -ss 76 -t 1 -i mix.wav -af volumedetect -f null - 2>&1 | grep max_volume`.

## Duck

Set `duck: true` on a cue when VO talks over it. The threshold is linear: 0.03 = −30 dB. Attack 20 ms and release 400 ms avoid pumping. In [opencode-automation](references/opencode-automation.md) the music drops ~5 dB under a podcast clip.

Set `duck: false` when the VO sits in the gaps of a steady bed. [tabman-vs-spaceman](references/tabman-vs-spaceman.md) needs no ducking: its lines land in gaps or over a calm bed.

## Muffle

Use it for the one sincere low before the brand. In opencode-automation the music runs muffled at 84.2–94.6 s, about 9 LU under the loud section, with a ~6.5 kHz rolloff. Write it as `{ "kind": "muffle", "from": 84.2, "to": 94.6, "gain": -9 }`.

## **Breath**

Lengths and placements are in [motion.md](motion.md#breath). On the audio side:

- Write each Breath as an `fx` `silence` span. It cuts reverb tails and music on the same frame as the picture.
- The next sound starts exactly at the span's end: in tabman-vs-spaceman the audio is silent 16.3–17.5 s and the reveal tone lands at 17.50 s.
- A dropout before a slam is a `silence` span of 0.10–0.15 s with the slam event `t` at its end.

## Loudness

Target −14 LUFS integrated, true peak ≤ −1.5 dBTP. The four references measure −15.2 to −16.8 LUFS, so −14 to −16 is on style; −14 matches platform normalization.

`mix.ts` runs both passes. By hand:

```bash
ffmpeg -i in.wav -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null -   # pass 1: read input_i, input_tp, input_lra, input_thresh, target_offset
ffmpeg -i in.wav -af "loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=<input_i>:measured_TP=<input_tp>:measured_LRA=<input_lra>:measured_thresh=<input_thresh>:offset=<target_offset>:linear=true,aresample=48000" out.wav
ffmpeg -hide_banner -nostats -i out.wav -af ebur128=peak=true:framelog=quiet -f null - 2>&1 | grep -E "I:|Peak:"   # verify
```

Linear gain works only when the mix's true peak sits at most 12.5 dB above its loudness (−1.5 − (−14)). Past that, ffmpeg switches to dynamic mode and limits every peak. `mix.ts` prints `loudnorm Linear` or `loudnorm Dynamic` and warns on dynamic. In a 12 s test, pass 1 read −19.1 LUFS / −4.7 dBTP: the result was −14.1 LUFS, dynamic, with every window peaking near −3.4 dBFS and the climax at −1.5. That is usable. For linear gain, compress and level the VO (above) and lower the loudest SFX by 2–3 dB: the same mix with the climax 2 dB lower read −19.3 LUFS / −7.3 dBTP and stayed linear.

## Phone speaker check

Phone speakers carry little below 150 Hz. A `thump` made only of a 45 Hz sine disappears there.

- Give every low hit some 100–200 Hz body or a `click` layer on top.
- Preview what a phone drops: `ffmpeg -i mix.wav -af highpass=f=150 phone.wav`, then listen.
- Then play the muxed video on a real phone speaker at mid volume. Every VO word and every hero sound must survive.

## Done when

- Every VO line is within 1 LU of the others before the mix.
- `mix.wav` measures −14 ±1 LUFS and true peak ≤ −1.5 dBTP.
- The VO is clear over the music on every line, and the climax hit is the loudest moment.
- Every Breath is an `fx` `silence` span, and no `muffle` span covers a VO line.
- The phone-speaker listen is done and noted in the report.
