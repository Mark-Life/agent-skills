# Story

The film is a short story with the product as its **plot engine**. Write it in this order: brief, tone, idea, beat sheet, VO. Timestamps from the worked examples are in [references/](references/).

## Brief

Ask these in one message. Write the answers to `brief.md`. Ask tone and aspect every time, even when you think you can guess.

| # | Question | Why |
|---|---|---|
| 1 | What is the pitch, in one line? | The **Literal** ladder starts from its words. |
| 2 | Which features must appear? Rank them. | Each one becomes a beat. |
| 3 | Who watches, and where? | Picks the platform and the jokes they get. |
| 4 | Which aspect: 16:9 (default), 9:16 (Stories, Reels, TikTok, Shorts), 1:1 or 4:5? More than one? | Each aspect gets its own layout ([design.md](design.md#aspects)). |
| 5 | How long? | 30–60 s for a reply or feature, 90–120 s for a launch film. |
| 6 | Which tone? Offer 3–4 modes from **Tone** below, with your pick. | Tone decides voice, music, palette and pacing. |
| 7 | What is the call to action, and its URL? | The end card. |
| 8 | Is this a reply to a post? Link it. | Opens with the **native hook**. |
| 9 | What real material exists: logo, icon, screenshots, recordings, brand colors? | Recreated UI must match the real app. |
| 10 | Budget tier: free only, or paid voice and footage after the animatic? | Gates paid calls. |
| 11 | Any topic, word or tone that is off-limits for this brand? | Sets the edge of the dark modes. |

Done when every row has an answer in `brief.md`, and tone and aspect came from the user.

## Tone

Tone is a choice per video. Read the brief, then offer 3–4 modes that fit, mark one as your recommendation, and say why in one line. The user may mix two (for example corporate parody that turns into horror, as in [hex-meetings](references/hex-meetings.md)).

| Mode | Suggest when | Recipe |
|---|---|---|
| **Deadpan horror / true crime** | Dev or design audience that likes dark humor; product about watching, tracking, control or "putting things somewhere". | Confession or tape format, low calm narrator, no music until the first wrong note, quiet Foley, grade cools as it goes, long still holds, black, then a cheerful card. |
| **Deadpan dark comedy** | The product keeps working without the user (automations, agents, background jobs). | Boring demo format, a sudden off-screen catastrophe at 15–25%, dead air, the product keeps succeeding in the UI, stakes climb, one sincere low, logo slam. |
| **Absurd escalation** | Any product with a bold claim, when dark is off-limits. | Take the claim literally and climb from plausible to cosmic (promotions, world records, Senate hearings). Counters climb. Bright UI, upbeat bed. |
| **Versus slapstick** | Replies, comparisons, "old way vs new way". | Two characters, two color worlds. The old way suffers in fast cuts with stamps; black beat; the new way wins calmly with one key. |
| **Wholesome cozy** | Consumer, family, notes, habits, small teams. | Warm palette, soft Foley, acoustic or lo-fi bed, small stakes (a fern gets watered, mom gets a call back). The twist is a kind one. |
| **Epic trailer** | Big launch, a version 2.0, a mundane tool sold as a blockbuster. | Black title cards, low drone, risers, slams, one gravel-voiced line per card. **Whiplash**: undercut it with a tiny real task at the end. |
| **Clean keynote** | Enterprise buyers, design-led brands, serious infra. | Near-black or white stage, one accent color, slow precise motion, one product on screen at a time, calm VO, at most one dry joke. **Breath** before the reveal. |
| **Corporate parody** | B2B, HR, meetings, compliance, onboarding. | Training-video or webinar format, stock smiles, cheesy chime, jargon read literally. Can tip into another mode at the turn. |

The twelve rules in [SKILL.md](SKILL.md) apply to every mode. Only the dose changes: a keynote uses **Disguise** and **Literal** lightly; horror uses them fully.

### Dark modes: how the references do it

All four references are dark or slapstick. Use them as the worked examples for the dark modes:

- [spaceman.md](references/spaceman.md): deadpan horror as a confession tape. The narrator never raises his voice. Bodies appear only wrapped and still.
- [opencode-automation.md](references/opencode-automation.md): deadpan dark comedy. The hard cut lands on the impact frame; the aftermath is the punchline. Claymation style keeps it funny, not gross.
- [hex-meetings.md](references/hex-meetings.md): corporate satire into body horror. Clean premium UI makes the gore read as a joke.
- [tabman-vs-spaceman.md](references/tabman-vs-spaceman.md): versus slapstick, cartoon suffering, no gore.

Rules for dark modes: keep violence off-screen or stylized (clay, toy-like 3D, wrapped shapes). Show the aftermath, not the act. End on a bright **Whiplash** card so the last feeling is a laugh. If the music or a line is explicit, tell the user at the script gate.

## Formats to Disguise as

Open as one of these. Recreate the signature props exactly: they make the viewer think they know what they are watching.

| Format | Signature props | Fits |
|---|---|---|
| Loom / screen demo | Webcam PiP that never moves, `● REC 00:00:00` counter, "Hey guys, quick demo of…", cursor | Dark comedy, absurd |
| Confession / interrogation tape | Tape-start click, seconds of room tone, calm narrator, quiet off-mic questioner, CCTV overlay (`REC`, `LIVE`, timestamp) | Horror |
| Video call | 2×2 tiles, white border on the active speaker, one name color each, "sorry, was on mute", "Starting now · Join" notification | Corporate parody, horror |
| Fighting-game versus | Names with their hotkeys under them, "VS." slam, stats HUD pill, "WRONG APP!!" stamps | Versus |
| Reply to a post | Recreated post card with handle and view count, cursor clicks reply | Any (see **Native hook**) |
| Product or download page | Typed URL, hero image, "Download for Mac" click | Any |
| Terminal / agent session | Prompt, log lines, diffs, "Auto-approve" toggle | Absurd, horror |
| News segment | "BREAKING" banner, lower third, ticker | Absurd |
| Movie trailer | Black title cards, release-date card, "This summer" | Epic |
| Keynote stage | Black stage, one product, a presenter clicker sound, "One more thing" | Keynote |
| Training video / infomercial | Tape grain, cheesy chime, "But wait", a phone number on screen | Corporate parody |

## Beat template

Times as % of runtime. The hook is in seconds because it is the same for every length.

| Beat | When | Job |
|---|---|---|
| Hook | 0–3 s | First frame is the **Disguise** format. Something familiar, plus one wrong detail. |
| Setup + **Plant** | 3 s to 15% | Show the real product flow honestly. Plant every payoff. |
| Turn | 15–25% | The format breaks. |
| **Literal** ladder | 25–80% | One rung every ~10 s, each rung a visible product action. |
| Peak | ~80% | The biggest image and the one loudest hit. |
| Low / hold | 80–90% | Slow down: one sincere beat or a long still hold. |
| **Breath** | ~90% | 0.75–1.5 s of black and silence. |
| **Whiplash** card | last 3–5 s | Tonal flip, one CTA. |

How the references fit it:

| Reference | Turn | Peak | Black | Card |
|---|---|---|---|---|
| [opencode-automation](references/opencode-automation.md) (105.8 s) | 18.3 s (17%) | escalation ends 83.9 s (79%) | 130 ms dropout at 94.62 s | 94.67 s (89%) + stinger |
| [hex-meetings](references/hex-meetings.md) (95.7 s) | first literal fix 24 s (25%) | merge 76.7 s (80%) | 90.73 s, 1.52 s | 92.3 s (96%) |
| [spaceman](references/spaceman.md) (115.3 s) | "one or two more" ~41 s (36%) | reveal 97 s (84%) | 110.53 s, 0.75 s | 111.3 s (97%) |
| [tabman-vs-spaceman](references/tabman-vs-spaceman.md) (34.05 s) | VS title card at 3.0 s | key shatters 11.6 s | 16.8 s, 0.9 s (mid-film, between the worlds) | 31.4 s (92%) |

Spaceman turns late because its tape format carries dread from frame one. A versus film puts its **Breath** in the middle, between the two worlds.

## Joke mechanics

| Mechanic | How | Example |
|---|---|---|
| **Literal** ladder | List every metaphor in the pitch and the user's jargon. Rank from plausible to absurd. One rung per ~10 s. Each rung is a product action with a real-looking diff, log line or result. | "zero latency" → `rm -rf jira slack linear` → `.tile { border:0 }` → four heads fused into one ([hex-meetings](references/hex-meetings.md)) |
| Understatement | The VO says a small number; the screen shows a huge one. | "one or two more" = 14 cameras; "a few photographs" = 4,812 ([spaceman](references/spaceman.md)) |
| Climbing counters | A number on screen keeps rising and proves the feature. | "Run #1" → "Run #2,473", "Last human input 194 days ago" ([opencode-automation](references/opencode-automation.md)); HUD keystrokes 05 → 33 ([tabman-vs-spaceman](references/tabman-vs-spaceman.md)) |
| Split attention | Chaos on one side, an oblivious "you" on the other. | Horror on the left while "you" scroll X on the right ([hex-meetings](references/hex-meetings.md)) |
| Callbacks | The end card or a late line pays off early details. Say the tagline twice: first as a pitch, then as the punchline. | Tagline at 16–21 s returns word for word at 98–104 s ([spaceman](references/spaceman.md)) |

**Plant** each payoff three ways before it fires: on-screen text, a VO line, a visible object. Fire it within ~3 s of the last plant.

## Native hook

For a reply to a post: recreate the post as a card (not a screenshot), show handle and view count, move the cursor to the reply icon, click, cut to the answer. In [tabman-vs-spaceman](references/tabman-vs-spaceman.md) the click lands at 2.3 s, black at 2.8 s, the title slams at 3.03 s. Hide one more callback to the poster inside the film.

## Ideation drill

Write 10 loglines in `ideas.md` with this shape:

> A **[familiar format]** about **[product]**, where **[the pitch taken literally]**, until **[the twist]**.

Score each 0–2 on six columns. Show the top 3 to the user with your pick.

| Column | 2 points when |
|---|---|
| Disguise | The format is instantly known to this audience. |
| Literal | The pitch words themselves drive the escalation. |
| Twist | One clear turn lands at 15–25%. |
| Coverage | Every ranked feature is a beat, not a mention. |
| Tone fit | It matches the chosen tone mode and the brand's limits. |
| Buildable | It needs only recreated UI, local assets and the budget tier in the brief. |

## Script and VO

Write `script.md` as a beat sheet table: `t (s)`, beat, picture, VO line, sound, plant/payoff. Every feature from the brief appears in the picture column.

VO rules:

- Budget 2.5 words per second of VO. A 15 s stretch holds ~37 words.
- One idea per sentence, 12 words or fewer.
- The punchline goes last, alone, as its own line and its own file.
- Text on screen carries the jokes; VO carries the structure. [tabman-vs-spaceman](references/tabman-vs-spaceman.md) uses 14 VO words in 34 s.
- Sync the VO noun to its UI event within ~0.2 s ("workspaces" = the switcher appears).
- Spell numbers and names the way they are spoken.
- In a narrated film, the VO is one continuous story. Each line follows from the line before and hands off to the next scene: motive, then method, then consequence. Read the VO column alone, top to bottom: it must make sense as one told story. A caption per feature fails: a cut where each line stood alone, with no link between scenes, failed owner review.
- **Deadpan**: the voice stays calm while the picture escalates. Put comedy in timing and in the gap between words and picture.

Voice tiers, character prompts and generation are in [voice.md](voice.md).

## Done when

- `brief.md` answers every brief question; tone and aspect were chosen by the user.
- `ideas.md` has 10 scored loglines and the user's pick.
- `script.md` has a `t` on every beat, every ranked feature is a beat, every payoff has three plants, and VO words ≤ 2.5 × VO seconds.
