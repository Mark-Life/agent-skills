# Self-check

**Receipts**: a video is done only when `check.ts` output, stills and one full watch prove it. Paste real output; a check that did not run is reported as "not run" with the reason. Install tools from [setup.md](setup.md).

Run the checks on every render the user will see: the animatic too, with `--no-transcript` if the VO is scratch.

## Machine checks: `check.ts`

```bash
bun scripts/check.ts out/final-16x9.mp4 --timeline timeline.json --out check/
```

Run it once per delivered aspect file.

It prints one row per check and exits 1 on any fail. A `warn` does not fail. Other flags: `--tolerance-frames 2`, `--json`, `--detector auto|librosa|rms`, `--model <ggml.bin>`, `--no-transcript`.

| Row | Pass when | When it fails |
|---|---|---|
| `duration` | Video and audio streams are equal within 1 frame and equal to `timeline.duration` | Set the [Remotion](https://github.com/remotion-dev/remotion) composition to `duration × fps` frames, then mux again. |
| `loudness` | Integrated −14 ±1 LUFS, true peak ≤ −1.0 dBTP on the encoded file (AAC encoding can lift peaks above the −1.5 dBTP of `mix.wav`) | Fix in [mix.md](mix.md#loudness), not on the mp4. |
| `sfx <id>` | A sound onset within ±2 frames (±67 ms at 30 fps) of `t − lead` | The file has silence at its head (trim it), the `lead` is wrong, or a louder sound masks it. A `riser` or `drone` fades in and has no onset, and a sound within 150 ms of another sfx merges with it: those misses are a `warn`, checked by ear. |
| `silence <from>-<to>` | Max volume under −45 dB inside each `fx` `silence` span | A sound or tail leaks into the **Breath**: move it or end it earlier. |
| `black <from>-<to>` (warn) | The picture is black during the silence span | Fine if the Breath is meant to show picture; otherwise cut to black in Remotion. |
| `vo <id>` | [whisper.cpp](https://github.com/ggml-org/whisper.cpp) on the **final mix** hears ≥ 80% of the line's words, found by text within ±2.5 s of the line's slot, because whisper word times drift up to 2 s (digits count as spelled words: "1" matches "one"). The row shows where the line was heard and its drift | Music masks it (duck or lower the bed), the line is mispronounced (retake one line, [voice.md](voice.md)), or `t` moved. |

Onsets come from `onsets.py` ([librosa](https://librosa.org)) through [uv](https://github.com/astral-sh/uv). Without uv the script falls back to an [ffmpeg](https://ffmpeg.org) level detector; the row says which one ran (`[onsets.py]` or `[ffmpeg rms]`). Report it.

The final-mix `vo` check catches what the per-line check in [voice.md](voice.md#transcription-qa) cannot: words lost under music and SFX.

### By hand: silence and black outside the timeline

`check.ts` checks the spans the timeline declares. List all the others too:

```bash
bun scripts/analyze.ts out/final-16x9.mp4 --out check/analysis
```

Read `check/analysis/silence.tsv` and `black.tsv`. Each span is either written in `timeline.json`, or deliberate dead air named in `script.md`. Anything else is a bug: a missing sound, a late VO file, a blank frame.

## Visual checks

| Check | How | Pass when |
|---|---|---|
| Contact sheet | `check/analysis/sheets/sheet_NNN.jpg` from the `analyze.ts` run above (`--fps-sheet 1` for one frame per second) | No flash frames, placeholder text, layout jumps or empty slots. |
| Cover | Per aspect: `ffmpeg -ss 0 -i out/final-<aspect>.mp4 -frames:v 1 check/<aspect>/cover.png` | It passes the **Cover** rule in [remotion-video](../remotion-video/SKILL.md), or the user supplies a separate cover image for the platform. |
| Still per beat | For each beat `t` in `script.md`, per aspect: `ffmpeg -ss <t> -i out/final-<aspect>.mp4 -frames:v 1 check/<aspect>/beat_<t>.png` | The beat reads in one glance with the sound off. |
| Plot text size | For each plot-critical text, multiply its font size in code by the zoom scale at that beat | It meets the scaled minimum in [design.md](design.md#aspects). Background gags may be smaller: they exist for the pause button. |
| Safe band (9:16) | Overlay the safe band from [design.md](design.md#aspects) on each 9:16 beat still | Plot text, faces, the cursor target and the CTA sit inside it. |
| End card | The last still | One CTA, URL readable, the **Ending** rule in remotion-video holds. |

Look at every still yourself. A still that was not opened is not a receipt.

## Taste pass: the twelve rules

The rules are defined in [SKILL.md](SKILL.md#taste-the-twelve-rules). Answer each with yes or no plus a timestamp. A "no" either gets fixed or goes in the report with a reason.

| Rule | Question |
|---|---|
| **Disguise** | Does the opening read as a known format, and where does it break? Is that at 15–25% of runtime? |
| **Plot engine** | Does every feature in `brief.md` appear as a beat where it acts, not one where it is explained? |
| **Literal** | Does the ladder climb one rung about every 10 s, from plausible to absurd? |
| **Plant** | Is each payoff planted three ways before it fires? Is the tagline said twice? |
| **Deadpan** | Does the VO stay calm and level while the picture escalates? |
| **Diegetic** | Is every word inside the world? Does a paused frame reward the viewer? |
| **Locked frame** | Does the camera move only with intent? |
| **Accelerate** | Do the gaps between events shrink toward the peak? List the gaps. |
| **Sync** | Does every visible event have its sound? Is there exactly one loudest hit, at the climax? |
| **Music cue** | Does something on screen start the music? Does the punchline stop it dead? |
| **Breath** | Is there black and silence right before the turn or the card? |
| **Whiplash** | Does the end flip the tone, right after the darkest or loudest frame, with one CTA? |

## One full watch

Watch each aspect start to finish at phone size: about 6 cm wide, on a phone speaker, mid volume. Note every moment you would scroll away, every word you missed, every joke that landed late. Then fix, re-render, and re-run `check.ts`.

A spot check is not a full watch. The report says which one happened.

## Report format

Lead with paths and runtime. Use placeholders only until the real values exist.

```
out/final-16x9.mp4     <W>×<H>  <fps> fps  <s> s
out/final-9x16.mp4     ...      (one line per requested aspect)

check.ts               <pasted table, verbatim>   onsets via <detector>
Stills                 check/<aspect>/cover.png, check/<aspect>/beat_*.png, check/analysis/sheets/
Taste                  <n>/12 yes; each "no" with its reason
Full watch             <done / not done>, <device>, <aspects>
Machine-only           <what only check.ts verified>
Spend                  ElevenLabs <chars> chars; footage <s> s; other
Licenses               CREDITS.md: <n> rows
```

## Done when

- `check.ts` exits 0 on every delivered file, and its output is pasted verbatim in the report.
- Every silence and black span is declared in the timeline or named as deliberate.
- A cover still and a still per beat exist for every aspect, and each was opened.
- All twelve taste questions have an answer with a timestamp.
- One full watch at phone size is done, or the report says plainly that it was not.
