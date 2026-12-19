---
name: pr-issue
description: "Use when writing a pull request, issue, or ticket — title or body — or before running `gh pr create` or `gh issue create`."
version: 3.1.3
---

# PR & Issue

Write the title and body **Vim-style** — `area: summary`, then labelled sections
in template order.

Three words carry this skill.
**Symptom**: every body opens with the thing a person noticed.
**Plain words**: every sentence reads like you explain it out loud to a smart
friend who has never seen the code.
**Receipts**: any output shown was really produced, never output that would
plausibly have been produced — and a change to rendered output shows that output.

A PR is read once, in a hurry, by someone deciding whether to approve. An issue
is read once, weeks later, by someone deciding whether to work on it — and again
by whoever picks it up. Write for a **cold** reader with no technical
background: a site owner, a designer, a reviewer from another team.

## Which artifact

A PR argues that a change should land. An issue argues that a change is needed.
The title, the `Problem` section, and the style rules are shared; everything
after them diverges.

| | Pull request | Issue / ticket |
| --- | --- | --- |
| Title mood | imperative — the change | indicative — the defect or the gap |
| Header block | none | `Labels:` / `Relates to:` |
| Body | Problem, Solution, Evidence, Risks | Problem, Reproduction, Expected vs actual, Proposed solution |
| Receipts | numbers measured on `main` and branch, tests you ran | steps that reproduce, revision the line numbers pin to |
| Tone of the fix | decided | proposed, with the open questions named |

**Read one reference, now, before drafting.** This file carries only what both
artifacts share.

- Writing a pull request → [`pr.md`](pr.md)
- Writing an issue, ticket, or bug report → [`issue.md`](issue.md)
- Writing a stack of pull requests → [`pr.md`](pr.md), then [`stack.md`](stack.md)

## The repo's own template

A repo's own template outranks this skill. This skill's templates are the default
for repos with none.

Find it before drafting:

```bash
find . -maxdepth 3 -path ./node_modules -prune -o \( -iname '*pull_request_template*' -o -iname '*issue_template*' -o -iname 'contributing.md' \) -print
```

When that finds nothing, GitHub falls back to the owner's public `.github` repo:
look in its root, `.github/`, and `docs/` with `gh api repos/<owner>/.github/contents/<dir>`.

When a template exists, keep its headings, order, checkboxes, and title
convention. Each rule it or `CONTRIBUTING.md` sets replaces the matching rule in
this skill, including the checks under Shared steps. The style rules and the
guardrail still apply inside its sections, and a checkbox is ticked only for
work done. Then place this skill's content:

- A matching section takes it: `Problem` under their "Motivation", `Evidence`
  under their "How was this tested?".
- A near home absorbs it with no new heading: in a Problem / Solution template,
  the evidence closes their Solution.
- Content with no home gets this skill's section, after all of theirs: a
  template with no place for risks ends with `## Risks`.

## Shared steps

1. Find the repo's own template, above.
2. Gather the ground truth in full. For a PR that is the diff
   (`git diff --stat <base>...HEAD`, then `git diff <base>...HEAD -- <file>`
   per file), read until every changed file is accounted for,
   not until the shape is clear. For an issue it is the code path that fails,
   read until you can name the line that decides the wrong outcome.
3. One artifact, one problem. A diff spanning unrelated areas splits into two
   PRs; a report bundling two defects splits into two issues.
4. Draft the title from the area of the largest coherent change.
5. Follow the reference for the artifact — it owns the middle of the body.
6. Cut every clause that would not change what the reader does. Done when the
   text above `Technical details` has under 400 words of prose.
7. Open it with a heredoc, so the markdown survives the shell:

   ```bash
   gh pr create --title "photos: show a soft preview while a photo loads" --body "$(cat <<'EOF'
   ## Problem
   ...
   EOF
   )"
   ```

Done when all six hold, plus that artifact's own checks:

- The title is `area: summary`, lowercase after the colon, no period, under 72
  characters.
- The body has that artifact's sections, in template order, then the
  `Technical details` block, and nothing else besides a stack overview. No `Changes`, no `Checklist`, no
  `Related issues` prose, no emoji, and no `Generated with` footer beyond what
  the harness requires.
- Above `Technical details`, the body has under 400 words of prose, and no
  section runs past two paragraphs. Tables, images, and diagrams do not count.
  `Technical details` has under 150 words, plus code excerpts. Going over needs
  a reason the reader would agree with.
- A reader with no technical background can say, from the text above
  `Technical details`, what was wrong, what changes, and what they will see.
  Each technical term there is one they act on or search for, explained in a
  few plain words.
- Every command, number, and result shown came from a run this session.
- A change to rendered output is shown where the template puts it — or, where
  nothing could be published, the body never mentions media.

**Never claim evidence that does not exist.** This is the one hard guardrail in
this skill: invented output is worse than no output, because the reader trusts
it. When a command was not run or a failure was not reproduced, the receipt is a
plain statement of that fact and of what was done instead.

> Not tested — no local Stripe webhook fixture for this event type. Verified by
> inspection against the `charge.refunded` payload in the Stripe docs.

**A visual change carries a visual receipt.** Rendered output that changed — a
component, a page, terminal output, a chart, a PDF — appears in the body; motion
or a multi-step flow wants a video or GIF walkthrough. A new feature has an after
and no before. A change to a mechanism — what re-renders, how data flows — shows a
real capture where one exists (react-scan outlines, a profiler trace, a table of
numbers).

**A change in shape carries an illustration**, so a cold reader sees the
structure before reading about it. A static shape — components, call order, who
owns what — is a `mermaid` diagram, one block for the before and then one for
the after, never two subgraphs in one block, which GitHub renders with the after
on top. Motion that no real capture shows — what re-runs, what flows where over time — is a motion
schematic: read [`motion.md`](motion.md).
Publish it anywhere a reader loads without credentials: `gh --attach` uploads to
GitHub, and a file committed to a branch or a release asset renders inline from
`raw.githubusercontent.com`, in a repo you own.

Where nothing can be published, the media and every mention of it are absent — no
placeholder, no broken link, no note. Unlike a test not run, this gap goes unnamed: a
stranger learns nothing from it.

## Title

`area` is the part a user knows by name — a page, a feature, a command.
Fall back to the module only when no user ever sees the change. Lowercase, one
or two words.

The summary says what a person will see, in plain words. A **PR** summary is
imperative or describes the new behaviour; an **issue** summary describes the
defect, specific enough to be recognised again by someone who hit it:

```
photos: show a soft preview while a photo loads
home: screen readers say each object once
statusline: show the commit when no branch is checked out
```

> Bad: `layout: move .lang-switch nav after <Header>`
>
> Good: `language switch: tab to it right after the header`

`Fix bug` names nothing, `Update auth.ts` names a file, and the bad title above
names code a cold reader has never seen.

## Problem

Both artifacts open with this section, and it is written the same way in each.

Symptom first, cause second. The opening sentence says who hits it and what
they see. The cause follows in everyday words: what the thing does today, and
why that goes wrong.

> Bad: `ObjectField` renders the cut-out `<img>` with a non-empty `alt` inside
> the card link, so the accessible name concatenates title and description.
>
> Good: A screen reader reads the name of each object on the home page twice,
> because the name and its long description are both part of the same link.

A reader who stops after the first sentence still learned the bug.

For a feature, the symptom is what a user cannot do today.


## Style

These rules are this skill applied to PRs and issues; the general form is the
`agent-to-human` skill, which is their source of truth. This section stands on its
own, so `pr-issue` works whether or not that skill is installed.

**Omit needless words.** Everything below is that rule, made mechanical.

**One sentence, one idea.** A sentence carrying three clauses joined by
semicolons and em-dashes is three sentences wearing a trenchcoat. Split it. If a
sentence runs past about thirty words, it has more than one idea in it.

**Plain words.** Describe what happens and what a person sees: "the page
waits", "the link shows the wrong text", "uses more mobile data". Use the word
you would say out loud: "web address", not "URL path"; "checks", not
"assertions". Keep a technical term only where the reader must act on it or
search for it, backtick it once, and say in a few words what it is:
"`SITE_URL`, the site's web address". Diagram boxes and table rows get plain
labels too.

**Technical details** close every body, in a collapsed block, for the reader
who works in the code. It holds the exact names the plain text leaves out:
files and `path:line` references, the cause in code terms, and each test
command with its totals. Under 150 words, plus any code excerpt.

```markdown
<details><summary>Technical details</summary>

...
</details>
```

**Prose, with bullets earned.** Prose is the default and carries any argument.
Bullets are permitted for three or more genuinely parallel items, one line each —
a list of the pages that changed, say. The numbered steps in an issue's
`Reproduction` are the one list a template asks for. A bulleted list that is
really a changelog of the diff is a PR that wants splitting; a bulleted list that
is really a paragraph with dashes in front of it is a paragraph.

**Tables for comparisons.** Results that compare — before against after,
option against option — go in a table, with a `Δ` column for
numbers. A list of results goes in bullets. A code block holds only text whose
exact characters are the point: a changed CLI output, an error message, a command
to copy.

**Present tense, about the change.** The sentences describe behaviour, not
authorship.

**Name a thing once.** Having written "the ENG / RUS / ARM language switch",
write "the switch" thereafter. Full ceremonial restatement of a symbol on each
mention is how a body doubles in length while saying nothing new.
