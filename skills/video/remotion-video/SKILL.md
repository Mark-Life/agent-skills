---
name: remotion-video
description: Use when making a video with Remotion, or composing screen recordings into a short showcase, demo or social video. Sets phone-first sizes, cover and data rules.
version: 1.0.0
---

# Remotion video

Rules for any [Remotion](https://github.com/remotion-dev/remotion) video. Assume every viewer watches on a phone, at a 1080 px square or 1080×1920 frame shown about 6 cm wide. Text that reads fine on a monitor is unreadable there.

## Sizes, 1080 px wide frame

| Element | Minimum |
| --- | --- |
| Headline | 84 px, bold |
| Kicker / label above a headline | 34 px |
| Body line, sub-headline | 42 px |
| Number in a stat tile | 120 px; its unit 48 px |
| Secondary line in a tile ("was 1,158 MiB") | 32 px |
| Footnote, source line | 28 px. If it cannot fit at 28 px, cut it. |
| UI text inside a screen recording | about 20 px after scaling. Crop and zoom into the region that matters instead of showing a whole window. |

Done when no visible text in any frame is under 28 px.

## Cover

The first frame is the thumbnail. It shows a visual (the product, a real screenshot, a chart) next to the headline, never text alone.

## Stats

Lead with the change, not the raw value: the big number is the delta (`−97%`, `12×`), and the before and after values sit under it, still readable.

## Data in recordings

Charts and lists in a recording must look like real use. Synthetic fixtures give straight lines and uniform rows that viewers spot at once. Take the shape from real data, for example real token counts per turn, and replace all private text with filler of the same length.

## Ending

The last frame says what the thing is in one line, plus where to find it (repo, PR, URL), for a viewer who has never heard of it.
