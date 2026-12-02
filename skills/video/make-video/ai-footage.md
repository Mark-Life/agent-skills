# AI footage

Use generated footage for what code cannot draw: a real-looking room, a security camera at night, a body that decays, a flesh cube. Code draws everything that must be exact: UI, text, logos, numbers. Generated shots are short, many, and graded as one.

**Paid generation starts only after the user approves the animatic** (stage 3 in [SKILL.md](SKILL.md)). Before that, use placeholder stills or one cheap still per shot.

## Models and cost

Prices checked 2026-12 from vendor rate-card summaries. They change often: open the pricing link before you quote a budget.

### Video

| Model | Rate | Audio | Max clip | Access |
|---|---|---|---|---|
| [Veo 3.1](https://ai.google.dev/gemini-api/docs/video) | $0.40/s (720–1080p), $0.60/s 4K | always on | 8 s | Gemini API ([pricing](https://ai.google.dev/gemini-api/docs/pricing)) |
| Veo 3.1 Fast | $0.10/s 720p, $0.12/s 1080p | on | — | Gemini API |
| Veo 3.1 Lite | $0.05/s 720p, $0.08/s 1080p | on | — | Gemini API |
| [Kling](https://klingai.com) 3.0 Turbo | ~$0.11/s 720p | native | — | [Kling API](https://app.klingai.com/global/dev) |
| [Runway](https://runwayml.com) | not checked: see [pricing](https://runwayml.com/pricing) | — | — | [Runway API](https://docs.dev.runwayml.com) |
| [Seedance](https://seed.bytedance.com/en/seedance) 2.x | token-billed, ~$0.14/s as a planning estimate | — | — | [BytePlus](https://www.byteplus.com/en/product/seedance) |
| [LTX](https://ltx.io) 2.3 | $0.06–0.32/s | yes | — | API, or [open weights](https://github.com/Lightricks/LTX-2) to run locally |

Build on models with no announced end date. One source reports that [Sora](https://openai.com/sora) 2 shut down on 2026-09-24.

### Stills

| Model | Rate | Access |
|---|---|---|
| Nano Banana Pro ([Gemini image](https://ai.google.dev/gemini-api/docs/image-generation)) | ~$0.13 per 1K image | Gemini API |
| Nano Banana 2 | ~$0.067 per image | Gemini API |
| [GPT Image](https://platform.openai.com/docs/guides/image-generation) 2 | ~$0.006 per low-quality 1024² image, token-billed | OpenAI API ([pricing](https://openai.com/api/pricing/)) |
| [Flux](https://bfl.ai) 2 pro / klein | ~$0.03 / ~$0.015 per megapixel | BFL API ([pricing](https://bfl.ai/pricing)), [weights](https://github.com/black-forest-labs/flux2) |

**Budget per kept shot** = clip seconds × rate × takes. Veo 3.1 at 8 s × $0.40 = $3.20 per take; 3–5 takes per kept shot. Show the user this number before the first paid call.

## Shot rules

| Rule | Do this |
|---|---|
| Short clips | Generate 3–5 s shots, one action each. Cut on action between them. |
| Takes | Budget 3–5 takes per kept shot. Keep the rejects' prompts in `CREDITS.md` too. |
| Hero still first | Make one still per shot and feed it as the first frame (image-to-video). Approve the still, then pay for motion. |
| One style phrase | Write it once in `script.md` and paste it into every prompt unchanged. Same seed and character sheet across shots. Example: `night security camera, grainy, blown-out porch light, slight green-grey tint, static wide angle`. |
| Last-frame conditioning | Where the model takes an end frame, use it for morphs and to join two shots. |
| One grade | Grade every clip with the same LUT in [ffmpeg](https://ffmpeg.org): `ffmpeg -i clip.mp4 -vf lut3d=film.cube -c:v libx264 -crf 16 -pix_fmt yuv420p -an graded.mp4`. |
| Hide drift | Crossfade, whip-cut or glitch across the seam between two generated shots. Keep each shot short enough that a face cannot drift. |
| Locked frame | For state changes over time, keep the camera prompt identical ("static, locked-off") so only the content changes. |

## Code draws all text

Generated text and logos come out misspelled and wobbling. Generate the scene clean, with no screens, signs or labels, and put every word on top in [Remotion](https://github.com/remotion-dev/remotion): UI, timestamps, logos, overlays. A monitor in a generated room shows a flat green or black screen; the real UI goes on it in code.

## Patterns from the references

| Pattern | Seen in | Rebuild |
|---|---|---|
| **CCTV plus overlay** | Spaceman, 33–110 s: grainy night footage, blown-out porch lights, green-grey tint. Overlay in white monospace caps: `FRONT DOOR`, `12-04-2025 02:13:43 AM`, red-dot `REC`, `LIVE` chip bottom-right, `ZOOM 3.6x` bottom-left. | Generate a clean night clip. Draw the overlay in Remotion: monospace, REC dot blinking at 1 Hz, timestamp ticking from the frame. Digital zoom = CSS `scale` + `image-rendering: pixelated`. |
| **Decay states** | OpenCode automations: one locked webcam shot of the character, then blood → skeleton hands → pigeons, cobwebs, plant overgrowth, light going cold. | Generate one base plate. Make each state as an image edit of that plate, so framing never moves. Animate each state 3–6 s with image-to-video. Hide each state change under a glitch or a VHS time-skip ([motion.md](motion.md)). No budget: Ken Burns on the stills plus a light flicker in Remotion. |
| **Merge clip** | Hex Meetings, 76.6–77.4 s: four heads slam into one flesh cube, the loudest hit of the film. | First/last-frame mode: the four tiles as the first frame, the cube as the last. Composite over the call window with a `screen` or `add` blend. Vein overlay as an alpha video. Glowing cables as SVG paths with an animated dash and a blur glow, drawn in code. |
| **Photo batch** | Spaceman, 58–68 s: a Photos grid of hedge shots, then one photo of the neighbor staring back. | Generate ~30 stills from one prompt with small variations. Tile them in a code-built Photos window; each tile loads blurry, then sharp, with a stagger. |
| **Stinger** | OpenCode automations, 98.2–105.8 s: a fisheye music-video parody after the logo. | Image-to-video from one designed still, then 4–5 jump cuts on the music beats. |

## Sound comes from the timeline

Model audio drifts, cannot be mixed per event, and rarely matches the cut. Drop it: `<OffthreadVideo src={clip} muted />`, or `-an` in ffmpeg. Give each visible action in the clip an event in `timeline.json` with its own sound ([sound.md](sound.md)).

## Credits and spend

Log every kept clip and still in `CREDITS.md`: file, model and version, date, prompt, seed, cost, and the vendor's terms link. Report the total paid seconds and cost to the user ([SKILL.md](SKILL.md) "Report to the user").

## Done when

- No paid call ran before the animatic was approved.
- Every generated clip is 6 s or shorter, started from an approved hero still, and graded with the shared LUT.
- No generated frame shows text, a logo or UI; all of it is drawn in code on top.
- Every generated clip plays muted, and its visible actions have events in `timeline.json`.
- `CREDITS.md` lists each kept asset with model, prompt, seed and cost, and the spend total matches the report.
