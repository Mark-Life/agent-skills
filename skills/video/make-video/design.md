# Design

How a frame looks: color, type, words in the world, depth, the end card, and the layout per aspect. Phone text sizes live in [remotion-video](../remotion-video/SKILL.md); this file says how to apply them per aspect.

## Palettes

**Two-world coding.** Give the problem and the product each a color world. Switch worlds hard, at the **Breath**. The viewer reads "before / after" with no words.

| Reference | Problem world | Product world |
|---|---|---|
| [tabman-vs-spaceman](references/tabman-vs-spaceman.md) | desktop `#5a0011` → `#4d050b`, accent `#c10f30`, hot red `#ff2a40` with glow | desktop `#171644` → `#0e1c37`, HUD mint `#65a69a`, success `#4bffa7` |
| [spaceman](references/spaceman.md) | warm desktop: windows `#e9e4df`, dunes `#c8a08a` | grade cools to blue-grey, cellar highlights `#9fa8b8` (the world turns cold as the story darkens) |
| [hex-meetings](references/hex-meetings.md) | near-black `#0c0e0e`, panels `#121414`, mint `#49f991` | horror layer: blood `#3d0505`, veins on `#2b1316`, cable glow `#9fffd5` |
| [opencode-automation](references/opencode-automation.md) | wallpaper `#1b133c` → `#133040`, app bg `#161616` | webcam is the only warm area; it goes cold grey as time passes |

**One color per character.** Use it on the rim light, the name dot and the log tag, so viewers track who speaks in a grid. Hex-meetings: Marcus `#daa574`, Maya `#9dbbeb`, Priya `#d989a4`, David `#ada2e4`. Mark the active speaker with a thin white border.

Palettes for tone modes from [story.md](story.md#tone) that have no reference:

| Mode | Start from |
|---|---|
| Clean keynote | near-black `#0d0d10` → `#1a1a1f`, white type, grey `#8a8a8f` for secondary lines, one brand accent |
| Wholesome cozy | warm neutrals `#e9e4df` / `#c8a08a`, sticky-note yellow `#f3e38a`, success green `#34c759` |
| Absurd escalation | dark UI plus brand-faithful app accents (for example GitHub "Merged" purple `#8349db`) |
| Epic trailer | black `#010101` cards, white `#ffffff` type, one accent that appears only on the title |

Take the product's own colors from the user's logo, site or app screenshot, sampled to exact hex.

## Type

| Use | Font | Notes |
|---|---|---|
| macOS and app UI | [SF Pro](https://developer.apple.com/fonts/) (its license covers Apple-platform UI mockups) or [Inter](https://github.com/rsms/inter) | Default for everything in a window. |
| Logs, HUDs, diffs, timers, filenames | [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono) | Speaker names as colored mono tags. HUD: caps, letter-spaced, in a rounded pill with a 1 px colored border. |
| Shouts and stamps | heavy rounded sans, caps, for example [Nunito](https://fonts.google.com/specimen/Nunito) Black | Stamp: 3 px border box, rotated about −6°, outer glow in the world color. |
| CCTV and tape overlays | [VT323](https://fonts.google.com/specimen/VT323) | White caps: `FRONT DOOR`, timestamp, red `REC` dot. |
| Handwriting | [Permanent Marker](https://fonts.google.com/specimen/Permanent+Marker) | Sticky notes on `#f3e38a`. |
| Wordmark | the brand's own; a pixel font such as [Silkscreen](https://fonts.google.com/specimen/Silkscreen) only if the brand uses one | Use the user's logo SVG as delivered. |

Load Google fonts in [Remotion](https://github.com/remotion-dev/remotion) with [`@remotion/google-fonts`](https://www.remotion.dev/docs/google-fonts), so text never renders in a fallback font.

## Diegetic text

Put every word inside the world: agent logs, notifications, chat, browser tabs, to-do items, order pages, calendar events, the menu-bar clock. Use no captions and no floating titles.

- **Plot text** is what the viewer must read to follow the story. It meets the size rules in **Aspects** below and stays on screen at least as long as it takes to read aloud.
- **Background gags** reward the pause button: sidebar titles, tab names, filenames. They may be small. Pack them densely.
- Tell time with the clock and dates on screen, not with VO. Spaceman's menu-bar clock covers one year without a word.
- Write in-world copy in the product's calm voice even when the content is absurd: "grafting optic nerves (12/12 preserved)".
- Use `.example` domains and fictional names for people who are not in on the joke. Shape fake data like real use ([remotion-video](../remotion-video/SKILL.md)).
- Versus and trailer modes may use one title card and stamps. Keep numbers in a diegetic HUD even then.
- When the platform plays muted (Stories, Reels, TikTok feeds), give each VO line a diegetic home: a chat bubble, a notification, a log line. Add styled captions only if the user asks.

## Depth

- Soft large shadow under every window; ~10 px window radius; ~8 px gaps between tiled windows.
- Dim inactive windows to about 50% when something else asks for attention (hex-meetings dims the call while the recorder pill appears).
- Rim-light 3D characters in their character color against near-black tiles.
- **Filmed-screen look** for horror and confession modes: the desktop is seen by a camera, not shown flat. Add a vignette, soft blur toward the edges and ~3% grain.

```tsx
<AbsoluteFill style={{ background: "radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.45) 100%)" }} />
```

Skip the filmed-screen look in keynote and cozy modes: there, flat and crisp is the style.

## End cards

The end card is the **Whiplash**: the tonal flip after the darkest or loudest frame. Pick one kind:

| Kind | Example | Build |
|---|---|---|
| Product output | Hex-meetings: the meeting-notes card is the product's real output; its summary pays off every running gag; buttons [Download for Mac] [Replay] | The real artifact the product makes, filled with callbacks, plus one CTA button. |
| Bright brand card | Spaceman: icon, name, one-line tagline, URL pill, confetti and a child's "Yay!" right after the bodies | Near-black gradient `#0d0d10` → `#1a1a1f`, white squircle icon, name, grey tagline `#8a8a8f`, URL in a `#2a2a2e` capsule. |
| Wordmark slam | OpenCode: 130 ms of silence, then the wordmark on black lands on a full-band hit; the subtitle fades in over 0.4 s | Black, centered wordmark, small mono subtitle. |
| Staggered black card | Tabman: icon, wordmark, URL fade in ~300 ms apart, one chime | Three elements, one sound. |

Size every element with the [remotion-video](../remotion-video/SKILL.md) table (the URL counts as a body line). The card answers its **Ending** rule: what the thing is, in one line, and where to get it. One CTA only.

## Aspects

Each aspect is its own Remotion composition with its own layout, fed by the same `timeline.json` ([timeline.md](timeline.md)). Keep slot positions in one map per aspect and let components read their slot. Cropping the 16:9 master is a fallback the user must accept ([render.md](render.md#aspect-variants)).

```ts
const layouts = {
  "16:9": { main: { x: 65, y: 65, w: 1110, h: 950 }, side: { x: 1205, y: 65, w: 650, h: 950 } },
  "9:16": { main: { x: 65, y: 269, w: 950, h: 560 }, side: { x: 65, y: 849, w: 950, h: 399 } },
} satisfies Record<string, Record<string, { x: number; y: number; w: number; h: number }>>;
```

### Per aspect

| Aspect | Frame | Layout strategy | Keep plot content inside |
|---|---|---|---|
| 16:9 | 1920×1080 | Locked desktop; windows side by side; split attention left / right. | ~65 px margin on every side. |
| 9:16 | 1080×1920 | Vertical stack in the middle band. One active window at full band width, the second element below it. Split attention top / bottom. | x 65–1015, y 269–1248 (Meta safe zone, below). |
| 1:1 | 1080×1080 | One hero window, centered, plus one small supporting element (PiP, HUD). Split attention as left / right halves. | ~65 px margin on every side. |
| 4:5 | 1080×1350 | The 1:1 layout plus a 270 px strip above or below it for the HUD, clock or notification lane. | ~65 px margin on every side. |

### 9:16 safe zone

Meta's Ads Guide for [Instagram Reels](https://www.facebook.com/business/ads-guide/update/video/instagram-reels) and [Instagram Stories](https://www.facebook.com/business/ads-guide/update/video/instagram-story) says to keep the top 14%, the bottom 35% and 6% on each side free of text, logos and key elements. At 1080×1920 that is top 269 px, bottom 672 px, sides 65 px. The bottom holds the caption, profile and CTA button. Use this zone for every 9:16 platform as the strict default. For TikTok ads, download the official safe-zone overlay for the exact placement from TikTok Ads Help (for example [TopView specs](https://ads.tiktok.com/help/article/tiktok-reservation-topview)): its size depends on caption length. Re-check these pages before a paid campaign: the values change.

Fill the whole 1080×1920 with picture (wallpaper, room, glow). Only plot text, faces, the cursor target and the CTA must stay in the band.

### Text sizes per aspect

The [remotion-video](../remotion-video/SKILL.md) minimums are for a 1080 px frame. Scale them by `k = short side / 1080`. All four default frames have a 1080 px short side, so `k = 1`: the table applies as written. A 4K master uses `k = 2`.

A 16:9 film that will play in a phone feed (X, LinkedIn) shows at phone width, so its text looks 1080/1920 = 0.56× as big as in a 9:16 film. For that case multiply every remotion-video minimum by 1.78, or crop-zoom into the region that matters.

### Re-stage a desktop story for 9:16

| 16:9 element | 9:16 version |
|---|---|
| Two windows side by side | Stack them: active window on top, the other below or as a peek strip. |
| Whole window with small UI text | Crop-zoom to the active region until UI text meets the screen-recording minimum in [remotion-video](../remotion-video/SKILL.md). |
| Webcam PiP | A card under the active window, same locked framing. |
| Menu bar | Decorative at the top, inside the unsafe strip. If the clock tells the story, repeat it as a large chip inside the band. |
| HUD pill, keycap overlay | Top and bottom edges of the band. |
| Notifications | Slide in at the top of the band, not under the status bar. |
| Cursor | 1.5–2× its 16:9 size, with a click ripple; shorter travel between targets. |
| Wide 3D shot | Re-frame the camera for vertical ([3d.md](3d.md)). |

## Done when

- Every color on screen comes from the chosen palette; each character owns one color; problem and product worlds switch at the **Breath**.
- Every word is diegetic, or the brief asked for captions or a title card.
- A still at every beat, in every requested aspect, shows all plot text at or above the scaled minimum and inside the safe band.
- The end card is one of the four kinds, passes the remotion-video **Ending** rule, and has one CTA.
