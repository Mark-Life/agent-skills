# Pull request

Read [`SKILL.md`](SKILL.md) first — it owns the title, the `Problem` section, the
visual receipts, the style rules, and the `Technical details` block. This file
owns the rest of the body.

## Steps

1. Write `Problem` from the failure, `Solution` from the idea.
2. Gather `Evidence`. Measure every number on `main` and on the branch with the
   same command, and run every test you cite. Done when each number and each
   result traces to a command run this session.
3. Walk every item of the `Risks` list below. Only then may it say `None`.

## Template

````markdown
## Problem

<prose>

## Solution

<prose>

<illustration, when the shape of the code changed>

---

## Evidence

<table: what changed | before | after | Δ>

<before | after images, when rendered output changed>

---

## Risks

<one bullet per risk, or `None`>

<Technical details block: changed files, the cause in code terms, tests run>
````

The template is exhaustive: four sections, then the collapsed details block.

## Problem

The shape is in `SKILL.md`. A PR keeps it short, often one or two sentences:
who hits the problem, what they see, and why, in plain words. The exact code
goes in `Technical details`.

When a change fixes a main defect and two incidental ones, the main defect owns
the first paragraph and the incidental ones share the second.

## Solution

What happens now, from the point of view of the person who hit the problem.
Cover what they see in the edge cases and when the new path fails.

> Bad: Enable Astro `prefetchAll` with `defaultStrategy: 'hover'`, and set
> `data-astro-prefetch="viewport"` on coarse-pointer devices.
>
> Good: The next page starts loading before the click: when you point at a link
> on a computer, and when a link comes onto the screen on a phone.

State the decision, not the argument for it. *Why the alternative was rejected*
belongs in a code comment, a commit message, or a design doc.

An illustration closes this section when the shape of the code changed: a new
call order, a moved responsibility, a new path for data. `SKILL.md` picks the
form. Illustrations explain; receipts prove, and live in `Evidence`.

## Evidence

Receipts that the change does what `Solution` claims, and at what cost. Lead with
the strongest one.

**Numbers.** When the change moves anything measurable — wait time, download
size, memory, build time — show before (`main`) against after (the branch).
Name each row by what a person notices, and say under the table how it was
measured:

> | What changed | before | after | Δ |
> | --- | --- | --- | --- |
> | Click to page shown, slow phone network | 464 ms | 131 ms | −72% |
> | Page download size | 182 kB | 186 kB | +4 kB |
>
> Median of 3 runs on the same machine.

A row that got worse stays in the table; `Risks` names the trade-off.

**Behaviour.** A bug fix shows the failing case and one unaffected case, before
and after:

> | Tabs to reach the language switch | before | after |
> | --- | --- | --- |
> | Home page | 31 | 5 |
> | Project page | 6 | 6 |

**Pictures.** Rendered output that changed shows here, before and after side by
side in a two-column table. A multi-step flow shows as a video or GIF walkthrough.
A new feature shows its after only.

**Tests** go in `Technical details`: one line per suite, with the totals and
what the new tests cover. When tests are the only receipt, `Evidence` says in one
plain sentence what they prove.

Never claim testing that did not happen — see the guardrail in `SKILL.md`.

## Risks

What a reviewer accepts by merging. Walk every item, and write one bullet for
each that applies: what a person might notice, then what limits it.

- **Security**: crosses a trust boundary — auth, input parsing, secrets,
  permissions, SQL, shell execution, deserialization.
- **Regression**: changes behaviour that callers or users rely on, or makes a
  number worse (a row that got worse in `Evidence`).
- **Merge**: forces other open branches to rebase or rework — a wide rename,
  moved files, a changed shared type, a schema migration, lockfile churn.
- **Product**: decides something the product owner would want to weigh — a
  default, what users see, what they can no longer do.
- **Rollout**: needs a step or an order at deploy — migration first, a new env
  var, a feature flag, a data change that cannot be undone.

> - **Regression**: pages download 4 kB more, to block harmful code pasted
>   into comments.
> - **Merge**: renames the cart code (`useCart` to `useBasket`) in 31 files;
>   other open branches that touch the cart need updating first.

When no item applies, a bare `None` on its own line is correct, and is the right
answer for most PRs.
