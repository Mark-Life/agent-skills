# Sound

**Sync**: every visible event gets one short sound, placed from the same `t` as the motion ([timeline.md](timeline.md)). **Music cue**: something on screen starts the music, and the punchline stops it dead. Levels and loudness are in [mix.md](mix.md). Sounds are built and placed with [ffmpeg](https://ffmpeg.org). Install tools from [setup.md](setup.md).

## Taste rules

| Rule | Do this |
|---|---|
| No event, no sound | Every sound answers something visible. A zoom is silent: the event it reveals gets the sound ([motion.md](motion.md)). |
| One hero per beat | One sound leads each beat. Ticks and keys sit far under the VO. |
| Short and dry | UI sounds 30–250 ms, no reverb. Whoosh 300–700 ms. Impact tail up to 600 ms. |
| Vary repeats | 2–3 variants per repeated sound, pitch ±8%, gain ±2 dB. Identical repeats sound cheap. |
| One loudest hit | Save it for the climax. In [hex-meetings](references/hex-meetings.md) UI sounds peak at −5 to −7 dBFS and only the merge impact reaches −2.6 dBFS. |
| **Accelerate** | One sound per event, so the sound rate climbs with the picture: [tabman-vs-spaceman](references/tabman-vs-spaceman.md) sparks go 0.33 → 0.13 s apart. |

## House style: pick one per film

| | **Foley** | **UI** |
|---|---|---|
| Sounds | Real key clicks, mouse clicks, keystrokes | Designed pops, blips, glitches, stamps, whooshes |
| Level | Very quiet, felt more than heard | Clear: −5 to −7 dBFS peaks, under 200 ms |
| Whooshes | None | Only on the first big move ([hex-meetings](references/hex-meetings.md): one, at the 8.5 s reflow) |
| Montage | One key click per cut, speeding up | One pop per state change, brighter than the music |
| Seen in | [spaceman](references/spaceman.md) | hex-meetings, tabman-vs-spaceman |

Write the choice in `script.md`. Mixing the two styles in one film sounds like two editors.

## Sound per tone mode

Tone modes are defined in [story.md](story.md#tone).

| Mode | Style | Music | Signature move |
|---|---|---|---|
| Deadpan horror / true crime | Foley | None until the first wrong note, then a drone | Riser that hard-stops into black |
| Deadpan dark comedy | UI before the music, beat-snapped after | A feature starts it | Near-silent dead air right after the shock |
| Absurd escalation | UI | Upbeat bed, events on the beat | One ding per rung of the ladder |
| Versus slapstick | UI | Two beds, hard switch at the **Breath** | Stamp thuds, accelerating key clicks |
| Wholesome cozy | Soft Foley | Acoustic or lo-fi bed | One warm chime |
| Epic trailer | UI, heavy | Drone and risers | Pre-drop gap, then the slam |
| Clean keynote | Foley or a few soft blips | Sparse pad, or none | Silence before the reveal, one chime |
| Corporate parody | UI, cheesy | Stock corporate bed | Hard stop when it tips into another mode |

## Sync

The sound starts at `t − lead`. Set `lead` per event:

| Sound | `lead` | Why |
|---|---|---|
| Click, pop, key | 0, at most 1 frame | The transient lands on the contact frame. |
| Whoosh | 0.07–0.13 s (2–4 frames at 30 fps) | The swell peaks when the motion peaks. |
| Impact, boom, slam | 0.10–0.17 s | Tabman: boom at 2.86 s, picture at 3.03 s. |
| Window open | Pop at 0, whoosh 0.06 s | Two layered events with one `t`. |
| Riser | its length (1.5 s for `sfx.ts`) | `t` is the hit it leads into; the riser hard-stops there. |

- Layer an impact: `thump` (body) + `click` (transient) + a short noise tail.
- Keep sounds off the VO's key words. The VO noun lands on its event within ~0.2 s ([story.md](story.md#script-and-vo)).
- Pan comes from the event's `x`. VO and music stay centred.
- **After the music starts, snap to the beat.** In [opencode-automation](references/opencode-automation.md), every UI event sits within ±40 ms of a beat, separate sounds stop, and music hits work as transition hits. Get the beat times with [librosa](https://librosa.org) through [uv](https://github.com/astral-sh/uv), then move each event `t` to the nearest one:

```bash
uv run --with librosa python -c "import sys,librosa as l; y,sr=l.load(sys.argv[1],sr=None); t,b=l.beat.beat_track(y=y,sr=sr,units='time'); print(t, b.round(2))" music/bed.wav
```

A 120 BPM test bed returned `119.7` and beats every 0.50 s. On a synthesized bed with off-beat hats it returned beats 0.27 s after each kick: check beat 1 against the kick before you snap.

## Music cue

Hold music back until the first wrong note. Music entered at 25% (hex-meetings), 33% (opencode-automation) and 35% (spaceman) of the runtime.

| Pattern | How | Seen in |
|---|---|---|
| **Diegetic** start | An on-screen action starts the music. The click and beat 1 are the same frame. | hex-meetings: Play click 24.09 s. opencode: playlist automation 35.05 s. |
| Hard stop | Music dies on the punchline: `out` at the frame, `fadeOut: 0`. Deadpan lines play in the quiet after. | hex-meetings: player freezes at 80.0 s. spaceman: riser stops on the black cut, 110.53 s. |
| Drone + semitone drop | `drone` enters at the first creepy beat, 10–15 dB under the VO. When things get worse, a second cue drops it a semitone: `asetrate=48000*0.9439,aresample=48000`. | spaceman: 108.4 Hz at 40.6 s, ~104 Hz at ~57 s. |
| Two beds, hard switch | Problem bed and product bed, cut at the **Breath** with silence between. No crossfade. The problem bed runs ~7 dB louder. | tabman: 4.6–16.0 s and 17.6–31.4 s. |
| Pre-drop gap | Strip to one held note for ~0.45 s, then the big hit lands on a cut. | opencode: 49.65–50.10 s, 808 at 50.13 s. |
| Muffle the low | Low-pass the music under the one sincere moment (`fx` `muffle`). | opencode: 84.2–94.6 s. |
| Dropout, then slam | 100–150 ms of total silence, then a full-band hit on the logo. | opencode: 130 ms at 94.62 s. |

Music under VO: low, simple, no vocals. Know the BPM, and put each cue `in`/`out` on a beat or on an event.

## Signature product sound

Give the product's core action one sound, the same every time, so viewers learn it by the second use: the [opencode-automation](references/opencode-automation.md) automation ding at 25.23 s and 32.54 s. Bookend the film: a ding at the open and a higher chime on the end card (hex-meetings: 1037 Hz at 0.26 s, 1660 Hz at 92.28 s). `sfx.ts` `ding` and `chime` use those two pitches. Make the signature sound with `--variants 0`: variants jitter pitch by ±8%, so it would not stay the same.

## Sources

### `sfx.ts`: free, deterministic

```bash
bun scripts/sfx.ts --out sfx/ --variants 3 --seed 1    # all recipes, 3 variants each
bun scripts/sfx.ts --out sfx/ --only click,pop         # a subset
```

48 kHz wav, peak near −3 dBFS. Set the level per event with `gain`. The same seed gives the same files. Starting `gain` values; tune by ear:

| Name | Sound | Length | Start `gain` |
|---|---|---|---|
| `click` | High-passed noise burst, 2.5–9 kHz | 30 ms | −20 |
| `pop` | Sine, pitch drop 880 → 180 Hz | 250 ms | −14 |
| `blip` | 1320 Hz + 1980 Hz fifth | 300 ms | −16 |
| `whoosh` / `whoosh_sweep` | Noise; the sweep runs a low-pass 500 → 8000 → 1000 Hz | 0.6–0.7 s | −14 |
| `thump` | Sine drop 155 → 45 Hz | 600 ms | −10 |
| `riser` | Chirp 200 → 1700 Hz + high-passed noise | 1.5 s | −16 |
| `glitch` | Gated FM square, 6-bit crush | 300 ms | −16 |
| `typing` | 5 jittered clicks | ~0.4 s | −22 |
| `stamp` | 70 Hz thud + paper-slap noise | 0.4 s | −10 |
| `ding` / `chime` | 1037 Hz two-tone / 1660 Hz bell | 0.7 / 1.6 s | signature |
| `drone` | 108 Hz + octave, stereo | 8 s | music bed |

Window close: reverse a pop (`-af areverse`). Swipe: a whoosh cut to 150–250 ms with `highpass=f=800`.

### ElevenLabs Sound Effects: hero and odd sounds

[Sound Effects API](https://elevenlabs.io/docs/api-reference/text-to-sound-effects/convert): `POST /v1/sound-generation` with `{text, duration_seconds, prompt_influence}`, header `xi-api-key`. A 0.5 s request returned a 0.48 s mp3, 44.1 kHz stereo. Paid at $0.12 per minute; the free tier is not for commercial use.

- Prompt length, material and dryness: "short dry plastic click, no reverb, close mic", "rubber stamp on paper", "heavy wooden speaker cabinet crashes onto desk".
- Generate 3–4 takes, keep the best 2–3 as `_1`, `_2`, `_3` variants.
- Convert: `ffmpeg -i in.mp3 -af "silenceremove=start_periods=1:start_threshold=-50dB" -ar 48000 sfx/name_1.wav`.

### Placeholder bed: free, local

For drafts with no library track yet: 120 BPM kick, off-beat hats, bass and a chord, 8 s, from [ffmpeg](https://ffmpeg.org) alone. Replace it before release.

```bash
ffmpeg -f lavfi -i "aevalsrc='0.9*sin(2*PI*(45+120*exp(-mod(t,0.5)*35))*mod(t,0.5))*exp(-mod(t,0.5)*9)+0.35*(random(0)*2-1)*exp(-mod(t+0.25,0.25)*70)*gte(mod(t,0.5),0.25)+0.4*sin(2*PI*if(lt(mod(t,4),2),110,146.83)*t)*exp(-mod(t,0.25)*7)+0.12*(sin(2*PI*if(lt(mod(t,4),2),440,587.33)*t)+sin(2*PI*if(lt(mod(t,4),2),554.37,739.99)*t)+sin(2*PI*if(lt(mod(t,4),2),659.25,880)*t))*(0.6+0.4*sin(4*PI*t))':c=stereo:s=48000:d=8" -af "lowpass=f=9000,alimiter=limit=0.7" music/bed.wav
```

It measured −9.4 LUFS, so the default cue `gain` of −14 dB sits it well under the VO.

### Libraries

Check the license on each file's own page before use.

| Source | License | Good for |
|---|---|---|
| [Kenney](https://kenney.nl/assets/category:Audio) | CC0 | UI Audio, Interface Sounds, Impact Sounds. Best UI start. |
| [Sonniss GDC bundles](https://sonniss.com/gameaudiogdc) | Royalty-free, commercial use, no attribution; terms per year | Pro Foley, impacts |
| [freesound](https://freesound.org) | Per file: CC0, CC-BY, CC-BY-NC | Filter to CC0. CC-BY needs a credit. Skip NC. |
| [Pixabay sounds](https://pixabay.com/sound-effects/) and [music](https://pixabay.com/music/) | Pixabay Content License | Free commercial use; no resale as-is |
| [Incompetech](https://incompetech.com/music/) | CC-BY | Music beds, credit required |
| [Free Music Archive](https://freemusicarchive.org) | Per track | Music beds |
| [YouTube Audio Library](https://www.youtube.com/audiolibrary) | Per track | Fine on YouTube; check terms for other platforms |
| [ElevenLabs Music](https://elevenlabs.io/docs/api-reference/music/compose) | Paid plan terms | Only when no library track fits; $0.15 per minute |

### `CREDITS.md`

Every third-party sound or track gets one row: file, source URL, author, license, where it plays. CC0 files too. Note the ElevenLabs plan for generated audio.

## Done when

- One house style is named in `script.md`, and every sound fits it.
- Every event with an `sfx` resolves to a file; a sound used three or more times has 2–3 variants.
- Exactly one loudest hit, at the climax.
- Every music cue starts on a visible action or a beat, and each hard stop has `fadeOut: 0`.
- `CREDITS.md` has a row for every third-party file.
- `check.ts` passes every `sfx` row.
