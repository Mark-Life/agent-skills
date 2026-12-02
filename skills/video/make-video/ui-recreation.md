# UI recreation

App UI is the main set of a product film. Build it so every click lands on a frame you chose, every string is a joke or a clue (**Diegetic**), and the camera stays still while windows act (**Locked frame**).

## Pick the source per shot

| Source | Use when | Cost |
|---|---|---|
| **Fake UI** (React components in [Remotion](https://github.com/remotion-dev/remotion)) | The product is not shipped yet, the gag needs impossible states (a counter at 4651:45:23, a diff that deletes Jira), or timing must be exact. All four reference films are fake UI. | Build time. Full control. |
| **Real recording** | The viewer must trust that the product really does this: real speed, real animation, real output. | Little control over timing and data. |
| **Hybrid** (default) | Real clip inside a fake window, fake cursor and zoom on top, fake desktop around it. | Best of both: the clip proves it, the wrapper directs it. |

Write the choice per shot in `script.md`, one word per beat: `fake`, `real` or `hybrid`.

## macOS window kit

Build these once as components, then reuse them in every scene. Values come from the reference films (measured at 720p; multiply by 1.5 for 1080p).

| Part | Spec |
|---|---|
| Traffic lights | `#FF5F57` close, `#FEBC2E` minimize, `#28C840` zoom. |
| Window | Radius ~10 px. Big soft shadow. Inactive windows dimmed ~50% when another window asks for attention. |
| Tiles | ~8 px gaps between tiled windows. |
| Vibrancy | `backdrop-filter: blur()` on sidebars and the menu bar, over a real wallpaper. Raise the blur until wallpaper shapes vanish and only color shows. |
| Text | `-apple-system` (SF Pro) for UI. Monospace for terminals, logs, diffs, HUDs. |
| Menu bar | Top strip, ~20 px tall at 720p. The active app name changes with focus (Finder → Music → Calendar). Clock on the right. |
| Pill / HUD | Dark capsule `#1c1c1e` at ~85% opacity, ~44 px tall at 720p, bottom center. Active item white. |
| Key chip | Bottom-left chip shows the keys pressed right now (`⌥` `4`, `⌘` + `tab`). Pressed key lights up. |
| Notification | Top-right toast. It is the cheapest way to deliver a plot line without VO. |
| Cursor | An SVG layer. Path and click timing: [motion.md](motion.md). |

Palettes per world and the "filmed screen" look (vignette, edge blur, grain): [design.md](design.md).

### Menu-bar clock as a story device

The clock tells time passing without a word. Treat each clock change as a beat.

| Reference | Clock |
|---|---|
| Spaceman confession | Tue Nov 25 11:48 PM → Dec 4 2:13 AM → … → Fri Nov 20 2026 11:58 PM. One year, as the VO's "a year ago" promised. Never said aloud. |
| OpenCode automations | Wall clock 2:14 plants the 2:15 chime, then jumps MAY 26 9:41 → NOV 22 10:00 while the body decays. |
| Hex Meetings | The recording timer runs ≈ video time − 5.5 s, so the in-world clock stays honest. |

Put each change in `timeline.json` as an event with an `id` (`{ "t": 40.6, "id": "clock-dec-4", "kind": "clock" }`). Keep the clock text in the scene code, keyed by that `id`.

## Fake data

Follow "Data in recordings" in [`remotion-video`](../remotion-video/SKILL.md#data-in-recordings). Then add:

- Domains end in `.example` (`vigil.example`, `yardsupply.example`). Invent app names for apps that do not exist ("Vigil").
- Every name, email and handle is invented. Real handles appear only with consent, as in a reply to a public post the user owns.
- Each visible string earns its place: a joke ("Return Alan's drill" in To Do), a plant (Slack: "greg did you really mount a 90 lb speaker *directly above your chair*"), or a number that climbs. Background gags may be small; plot text follows the size rules in `remotion-video`.
- Third-party apps (Slack, GitHub, Spotify) appear as props with their real accent colors, so they read at a glance: GitHub "Merged" `#8349db`.
- The user's own product gets pixel-faithful UI. Ask for a screenshot or the real CSS tokens before building it.

## Record real UI

Record without a cursor, at 2× the final size where possible, and crop later. Record silent: sound comes from the timeline ([sound.md](sound.md)). Tool installs: [setup.md](setup.md).

**Web app, scripted** with [agent-browser](https://github.com/vercel-labs/agent-browser):

```bash
agent-browser open https://app.example.com
agent-browser set viewport 1920 1080
agent-browser record start assets/rec/raw.mp4 --fps 60 --contact-sheet
agent-browser click @e3            # the planned actions
agent-browser record stop
```

`--contact-sheet` saves a timestamped PNG at each visual change. Use those times as event `t` values (plus the clip's offset in the film), so each click sound lands on its click. `set viewport <w> <h> 2` switches capture to screenshots and can drop frames on busy pages; launch with `--args "--force-device-scale-factor=2"` instead.

**Web app from code** with [Playwright](https://playwright.dev/docs/videos):

```ts
const context = await browser.newContext({
  viewport: { width: 1920, height: 1080 },
  recordVideo: { dir: "assets/rec/", size: { width: 1920, height: 1080 } },
});
// ...actions...
await context.close(); // the video is written on close
```

Set `size` explicitly: the default scales the video down to fit 800×800.

**Native macOS app** with the built-in `screencapture`:

```bash
screencapture -v -V 20 -x -R <x>,<y>,<w>,<h> assets/rec/raw.mov   # 20 s of one region, no shutter sound
```

Or [ffmpeg](https://ffmpeg.org) with no cursor: `ffmpeg -f avfoundation -list_devices true -i ""` to find the screen index, then `ffmpeg -f avfoundation -framerate 60 -capture_cursor 0 -i "1:none" assets/rec/raw.mov`. Both need Screen Recording permission for the terminal.

**Normalize** every clip before it enters Remotion: constant frame rate, no audio.

```bash
ffmpeg -i assets/rec/raw.mov -vf fps=30 -c:v libx264 -crf 16 -pix_fmt yuv420p -an assets/rec/clip.mp4
```

## Clean and place the clip

- Clip has speech or long dead air (a founder talking over a demo): run [`clean-cut`](../clean-cut/SKILL.md) first, then use its output as the asset.
- Silent clip: pick the span in Remotion. `<OffthreadVideo src={clip} trimBefore={…} durationInFrames={…} playbackRate={…} muted />`.
- Hybrid: put the clip inside the window component, draw the fake cursor over it at the recorded click positions, and zoom one wrapper toward the action ([motion.md](motion.md)).

## Per aspect

Lay out each aspect on purpose ([design.md](design.md) holds the safe zones).

| Aspect | Fake UI | Real recording |
|---|---|---|
| 16:9 | Full desktop, windows side by side. | Full window, zoom into the active region. |
| 9:16 | One window full-bleed, or windows stacked top to bottom. Keep the menu bar and clock if they carry story. | Record the app's mobile layout at a phone viewport, or crop to the active region and zoom. |
| 1:1, 4:5 | Two windows stacked, or one window plus the HUD. | Crop to the active region and zoom. |

## Done when

- Every UI shot in `script.md` is marked `fake`, `real` or `hybrid`.
- Every visible name, handle and domain is invented, owned by the user, or used with consent; every made-up domain ends in `.example`.
- Every recorded clip is constant frame rate, silent, and has its click times in `timeline.json`.
- A still at every UI beat, at each target aspect, shows plot text at the size `remotion-video` asks for.
