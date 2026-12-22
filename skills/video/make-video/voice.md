# Voice

The voice carries the structure; the picture carries the jokes. Lock the cut with a free voice, then pay for the final voice one line at a time. Writing rules for VO lines (2.5 words/s, 12-word sentences, punchline alone) are in [story.md](story.md#script-and-vo). Install every tool here from [setup.md](setup.md).

## Tiers

| Tier | Engine | Cost | Use for | Measured on an M-series Mac |
|---|---|---|---|---|
| 0 | macOS `say` | free | Scratch VO for the animatic | 2.0 s per line |
| 0 | [tiny-voca](https://github.com/n4ze3m/tiny-voca) (voices `F2`, `M2`, English only) | free | Scratch VO that sounds less robotic | 5.0 s of audio in 1.19 s warm |
| 1 | [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) via [mlx-audio](https://github.com/Blaizzy/mlx-audio) | free | Clean narrator, internal demos, replies | 5.13 s of audio in 10.7 s incl. model load |
| 1 | [Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS) via mlx-audio | free | Local acting (`--instruct`) and voice cloning | 3.76 s of audio in 8.9 s warm; first run 125 s incl. download |
| 2 | [ElevenLabs](https://elevenlabs.io/docs) `eleven_v3` (audio tags), `eleven_multilingual_v2` (stable), instant or professional voice clone | $0.08 per 1k chars | Anything shipped with character | 20-char line in 1.8 s round trip |

Rule: **lock the cut on tier 0 or 1, regenerate on tier 2 per line**, only after the animatic gate. One wav per line means one bad take costs one line. A 15 s VO is ~250 chars, about $0.02.

Kokoro has no acting: put the comedy in cut timing. Qwen3-TTS is the best free option for a delivery that needs emotion.

[qwen3_tts_rs](https://github.com/badlogic/qwen3_tts_rs), a Rust + [MLX](https://github.com/ml-explore/mlx) build of Qwen3-TTS, did not build on Xcode 26.5 ([setup.md](setup.md#qwen3_tts_rs-optional-did-not-build)). Run Qwen3-TTS through mlx-audio.

## ElevenLabs account limits

Current plans and rates: [ElevenLabs API pricing](https://elevenlabs.io/pricing/api).

| Plan | Chars per month | Notes |
|---|---|---|
| Free | 10k | No commercial use. Keep test calls to a few words. |
| Starter | 75k | Commercial use starts here. Instant voice clone. |
| Creator | 275k | Professional voice clone. |

`GET /v1/user/subscription` shows `character_count` and `character_limit` for free. Run `bun scripts/tts.ts timeline.json --dry-run` first: it prints the char count per line without spending anything.

## Directing

Write a character prompt for each voice: age, accent, energy, mic distance. Example: "dry, deadpan male, 30s, close mic, low energy, slightly amused". Use it for ElevenLabs Voice Design, Qwen3-TTS `--instruct`, or to pick a stock voice.

**Deadpan** is the default read: calm, even, never louder as the picture escalates. The [spaceman](references/spaceman.md) narrator sits at f0 80–90 Hz, ~130 wpm, with 2–3 s gaps.

Two voices: give each a different pitch and pace. Leave 0.15–0.3 s between turns. Overlap only for an interruption.

### ElevenLabs v3 audio tags

Put tags in square brackets before the words they color. Guide: [Eleven v3 prompting](https://elevenlabs.io/docs/best-practices/prompting/eleven-v3).

| Need | Write |
|---|---|
| Emotion | `[sighs]` `[whispers]` `[sarcastic]` `[curious]` `[excited]` `[crying]` `[mischievously]` `[laughs]` |
| Voice color | `[low, gravelly voice]`. A tag must suit the voice: a gravelly tag on a soft voice fails. |
| Pause | `...`, a dash, or a new short sentence. v3 has no `<break>` tag. |
| Emphasis | CAPS on one word: "VERY". |
| Interruption | End the line with a dash, start the next with `[interrupting]`. |

Set stability to Creative or Natural for tags to work. Robust ignores them.

Dialogue in one request: [Text to Dialogue](https://elevenlabs.io/docs/api-reference/text-to-dialogue/convert), one voice id per speaker:

```
Speaker 1: [excitedly] Sam! Have you tried the new one?
Speaker 2: [curiously] Just got it. The clarity is amazing.
```

Continuity across separate lines: `previous_text` and `next_text` (or `previous_request_ids`, up to 3) keep the tone even. `tts.ts` sends neighbour lines for every model except `eleven_v3`.

Timings: [with-timestamps](https://elevenlabs.io/docs/api-reference/text-to-speech/convert-with-timestamps) returns `audio_base64` plus `alignment` with `characters[]`, `character_start_times_seconds[]`, `character_end_times_seconds[]`. Tag text is part of the alignment: in a test, `[sighs] Meet Tabman.` gave `[sighs]` the span 0.00–0.56 s. Drop bracketed tokens before you use the words for captions or lip sync.

Other models, from `GET /v1/models`: `eleven_flash_v2_5` (cheap, fast), `eleven_v4` (listed, untested). [Voice Design](https://elevenlabs.io/docs/api-reference/text-to-voice/design) makes a new voice from a 20–1000 char description.

### Qwen3-TTS via mlx-audio

```bash
"$MLX_AUDIO_PYTHON" -m mlx_audio.tts.generate \
  --model mlx-community/Qwen3-TTS-12Hz-0.6B-CustomVoice-6bit \
  --voice ryan --lang_code en \
  --instruct "Calm, flat, deadpan narrator. Low energy." \
  --text "One terminal. Forty-seven keystrokes." \
  --output_path vo --file_prefix vo_02 --audio_format wav
```

| Model family | Does |
|---|---|
| `...-CustomVoice-*` | Preset speakers (`ryan`, `vivian`, `serena`, `aiden`) plus `--instruct` for emotion and style. |
| `...-VoiceDesign-*` (1.7B) | `--instruct` describes a new voice in words. |
| `...-Base-*` | Clone: `--ref_audio ref.wav --ref_text "exact transcript"`. Pass no `--voice`. |

Output is 24 kHz mono. In `tts.ts`, set the voice to `{ "tier": 1, "engine": "qwen3", "voiceId": "ryan", "instruct": "..." }` and run it with `--takes 3`. Qwen3-TTS takes vary a lot: in one film, takes of the same line added fillers ("Ah"), noise read as words, and one take ran to 23 s. `--takes` makes N takes per line, keeps only takes whose whisper transcript equals the script and that have no pause over 0.9 s, picks the one nearest the median length, and levels it to −18 LUFS. Listen to the rejects in `vo/takes/` when a line fails.

### Kokoro and tier 0 by hand

```bash
"$MLX_AUDIO_PYTHON" -m mlx_audio.tts.generate --model mlx-community/Kokoro-82M-bf16 \
  --voice af_heart --lang_code a --text "..." --output_path out --file_prefix x --audio_format wav
say -v Samantha -o a.aiff "..."            # [[slnc 500]] inserts a 500 ms pause
DIZIONE_DATA=weights/phonemizer python -m tiny_voca.infer --checkpoint weights/tiny-voca.pt --voice M2 --text "..." --output a.wav
```

## Character recipes

All four ran on a 2 s v3 line. Apply them to the line's wav before the mix.

| Character | ffmpeg | Seen in |
|---|---|---|
| Phone or car call | `-af "highpass=f=300,lowpass=f=3400"` | [hex-meetings](references/hex-meetings.md): Priya "in the car" |
| Chorus ("Them") | 4 takes, pitch ×0.94–1.03, 15 ms apart: `[1]asetrate=48000*0.97,aresample=48000,adelay=15\|15[b];[2]asetrate=48000*1.03,aresample=48000,adelay=30\|30[c];[3]asetrate=48000*0.94,aresample=48000,adelay=45\|45[d];[0][b][c][d]amix=inputs=4:normalize=0,volume=-9dB` | hex-meetings: four heads in unison |
| Interview tape | VO `lowpass=f=10000` plus pink-noise room tone `lowpass=f=10000,volume=-43dB`, `amix normalize=0` | spaceman: narrator band-limited to ~10 kHz, hiss at ~−43 dB |
| Off-mic voice | `-af "aecho=0.8:0.9:60\|90:0.35\|0.25,lowpass=f=6000,volume=-12dB"`: lands about 14 LU under the dry line | spaceman: detective ~14 dB quieter |

Use the dry line for timing checks; the effect does not move word times.

## How `tts.ts` uses the timeline

```bash
bun scripts/tts.ts timeline.json --dry-run            # lines, tiers, engines, char counts; no calls
bun scripts/tts.ts timeline.json --tier 0             # whole script as scratch
bun scripts/tts.ts timeline.json --takes 3            # tier 1: 3 takes per line, pick a clean one
bun scripts/tts.ts timeline.json --only vo_03,vo_07   # retake two lines
```

- Each `vo[]` line uses `voices[line.voice]`. `--tier` forces one tier for all lines.
- `voiceId` per tier: `say` voice name (tier 0), Kokoro voice like `af_heart` or Qwen3-TTS speaker like `ryan` (tier 1, by `engine`), ElevenLabs voice id (tier 2). Tier 2 defaults to `eleven_multilingual_v2`; set `"model": "eleven_v3"` for tags.
- `--takes N` applies to tier 1 lines. Use it for every Qwen3-TTS line. Each take prints its length and `clean` or why it was rejected.
- Writes `vo/<id>.wav` (48 kHz mono) and `vo/<id>.words.json`, then sets `file` in `timeline.json`. It rewrites the whole file with 2-space JSON.
- Tiers 0 and 1 trim leading silence (20 ms kept), so `t` is where speech starts. Kokoro wavs start with ~0.4 s of silence. With `--takes`, the tail is trimmed too (80 ms kept).
- Word times come from the ElevenLabs alignment on tier 2, from [whisper.cpp](https://github.com/ggml-org/whisper.cpp) on tiers 0–1.
- Warns when a line ends after the next line starts, or after `duration`. Fix by trimming words or moving `t`.

## Transcription QA

Transcribe every generated line and diff it against the script. Retake lines that drop, add or mangle words.

| Need | Tool | Command |
|---|---|---|
| Word timestamps | whisper.cpp | `ffmpeg -i vo.wav -ar 16000 -ac 1 a16.wav && whisper-cli -m ~/.cache/whisper-cpp/ggml-small.en.bin -f a16.wav -ojf -of w -ml 1 -sow --prompt "Tabman, Spaceman"` |
| Text only, fast | [Hex](https://github.com/anomalyco/hex) CLI | `/Applications/Hex.app/Contents/MacOS/hex transcribe --json vo.wav` → `{version, status, text}` |
| Fillers, speakers, noisy audio | [ElevenLabs Scribe](https://elevenlabs.io/docs/api-reference/speech-to-text/convert) | `POST /v1/speech-to-text`, `model_id=scribe_v1`. Paid; use when whisper fails. |

Receipts from a 2 s v3 line: whisper took 0.67 s and returned `*Sigh*`, `Meet`, `Tabman.` with times; Hex returned `Meet Tabman`. `--prompt` with product names spelled "Tabman" right.

Normalize both sides before the diff: lowercase, drop punctuation, drop `[tags]` and `*sighs*`. Whisper writes spoken numbers as digits ("Forty-seven" came back as "47"), so compare numbers as values. Near-homophones fail too: Kokoro's "Except the plant." came back as "accept the plant" in the final mix. Reword the line ("But not the plant." passed) instead of retaking it.

## Done when

- Every `vo[]` line has a `file`, and `tts.ts` printed no overrun warning.
- A whisper transcript of each line matches its `text` after normalization.
- Tier 2 lines were generated after the animatic gate, and the char count spent is in the report.
- Each character recipe was applied to the right lines and nowhere else.
