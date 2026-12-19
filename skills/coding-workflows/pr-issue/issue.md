# Issue

Read [`SKILL.md`](SKILL.md) first — it owns the title, the `Problem` section, and
the style rules, and the `Technical details` block. This file owns the rest of
the body.

For a feature or chore ticket, drop `Reproduction` and `Expected vs actual`. The
symptom is what a user cannot do today; keep `Problem` and `Proposed solution`.

## Steps

1. Reproduce the failure yourself, then write the steps you actually took.
2. In `Technical details`, cite code as `path/to/file.ts:LINE`, and name the
   revision those line numbers pin to (`git rev-parse --short HEAD`), so a
   reader can still find them on a branch that has moved.
3. Write `Proposed solution` as a proposal, and end it with what you are unsure
   of.

## Template

````markdown
# area: what is wrong

**Labels:** bug
**Relates to:** #850, #914

---

## Problem

<prose>

<image, when the defect is in rendered output>

## Reproduction

<prose lead-in>

1. <step>
2. <step>

## Expected vs actual

Expected: <one sentence>

Actual: <one sentence>

## Proposed solution

<prose>

<Technical details block: code excerpts with path:line, the revision, the test to change>
````

The template is exhaustive: the header, four sections, then the details block.

## Header

Two lines above the rule, both optional, neither prose. `Labels:` carries the
labels the tracker actually defines. `Relates to:` carries issue numbers and
nothing else — an explanation of the relation belongs in `Problem` if it matters.

## Problem

The shape is in `SKILL.md`: symptom, then cause, in plain words.

Say in plain words where else the same mistake is copied. Whoever fixes it
needs the code, so `Technical details` carries it: the lines that decide the
wrong outcome under a `path:line` comment, the type or list that has no room
for the right answer, and the revision the line numbers pin to. Line numbers
drift; the revision lets a reader find them anyway.

> The same mistake is copied in three places. One copy already explains the
> missing permission in its message text, but still sends the generic error
> code, so a program can only tell the cases apart by reading English.

When the defect is in rendered output, a picture of it sits under the plain
paragraph. When it is in a mechanism — wasted renders, a bad data flow — the before
column of a motion schematic ([`motion.md`](motion.md)) sits there instead.

## Reproduction

Numbered steps someone else can follow on a machine you do not control. Lead in
with one sentence naming what the reader must supply — the account, the fixture,
the upstream that behaves the right way — because a step list that assumes a
setup nobody has is not a reproduction.

> Needs a Google account. Connect it with permission for Gmail only.
>
> 1. Read your inbox through the connection. It works.
> 2. Open a Calendar event through the same connection.
> 3. The error says "sign in again". Signing in again gives the same error.

Each step is an action or an observation, never both. The last step is the
failure, stated so plainly that a reader can tell whether their own run
reproduced it.

Never claim a reproduction you did not run — see the guardrail in `SKILL.md`.

## Expected vs actual

Two sentences, one each, labelled. This is the section a triager reads first and
the one a fixer checks against at the end, so it repeats what `Problem` already
said — and that repetition is the point. Both say what a person sees, in plain
words.

> Expected: when a connection lacks one permission, the error says which
> permission is missing, so the user knows signing in again will not help.
>
> Actual: every refused request shows the same "sign in again" message, even
> when signing in again cannot fix it.

## Proposed solution

A direction, not a patch, in plain words. Say what the fix does, what stays
untouched, and which existing test will have to change; its path goes in
`Technical details`.

Then name what you are unsure of. A PR's `Solution` is decided; an issue's is a
proposal, and the open questions are the most useful lines in it — they turn a
report into a design conversation before anyone writes code.

> One new error code for "missing permission" seems right, with each of the
> three copies learning to spot it in its own way. Open question: should the
> message name the missing permission when the other service tells us which one?

Resist writing the diff here. If the proposal is long enough to need code, the
code belongs in the PR that closes the issue.
