---
name: full-project
description: "Use when the user brings an idea for a whole project (a package, an app, a business, or something with no code) and wants it taken from idea to finished: 'build this project', 'take this idea all the way'. Covers research, name, goals, the build and the launch. For one change that ends in a PR use `full-cycle`; to only scaffold a repo use `new-project`."
version: 1.0.0
---

# Full project

**Orchestrator**: the main thread briefs, decides and reports, so the human can
always talk to it. Background agents do the work.
**Receipts**: every claim has a link or a command you ran behind it.

## 1. Validate

Your training data is older than today: search for what exists now. Start with
one quick search. Unless it finds a clear match, fan out agents, one angle each:
finished products, open-source peers, other approaches, the field's benchmarks
with current best results. Include projects from the last year.

Run the closest peer on each thing the human asked for: READMEs overpromise. If
it falls short, prototype the riskiest part in a scratch directory and measure
it against that peer or the ground truth. Without code, test demand or cost.

Show the closest peers in a table (link, last release, what it lacks), then the
verdict:

- **Exists**: recommend it, show how to start, and stop, even if told not to
  ask. Go on only if the human still wants to build.
- **Close**: fork or contribute when its core is right and the licence allows.
- **Missing**, or close with a wrong core: build. Pick the language from the
  peers and constraints. Shape it with the `product` skill.

## 2. Name

Skip when the human says so, or when nothing will be public. Propose 3 to 5
names, each checked live:

- **Registries** the project will use (npm, PyPI, crates.io), and GitHub.
- **Web search**: drop a name that something known in the field already has.
- **Domain**: `.com` for a business or broad product, `.dev` for a package or
  tool. Ask a connected registrar (often Cloudflare) for availability and price.
  Or `curl -sL -o /dev/null -w '%{http_code}' https://rdap.org/domain/<name>`:
  404 means unregistered, but maybe reserved or premium.

## 3. Goals

Write a short numbered list, in plain words, of the final state. Each goal can be
checked, by a number where possible.

Then ask once, in one short message: verdict, name, goals, open questions and
permissions needed, each with your pick marked `(recommended)`. While you wait,
only research and prototype. If told not to ask, take your picks and start.

## 4. Run

Keep a roadmap file in the project: goals, steps with state, decisions, granted
permissions, and a separate **needs a person** list. Update it after every step,
so a new session can continue from it alone.

Loop: take the step that moves the weakest goal most, measure, keep gains.

1. **Build** one step as one PR (`pr-issue` skill), or one deliverable when
   there is no code. Start a repo with `new-project` when its templates fit.
2. **Review** with a fresh, skeptical agent that runs the thing itself.
3. **Fix**, then replay the reviewer's failing cases.
4. **Merge** if allowed; otherwise stack the next step on top.

Run two or three separate steps in parallel. Limit machine
load; lock shared devices. For a hard step, use `full-cycle`.

A goal is **Done** only when proven; otherwise **Partly**, with what is left.
Throw away numbers that do not repeat.

When blocked, work around it in your own code first, then report it upstream;
patch a dependency last. When this machine cannot run something, find one that
can: CI runners, emulators, a cloud host. When nothing can, prepare everything
under written assumptions and add simple tester steps to **needs a person**.

When you need the human's review, finish everything else first, then send a link
to a video of it working (`share` or `media-cdn`).

Stop when every goal is Done and another round adds little, only **needs a
person** is left, or the human says so.

## 5. Present

Give the audience what it expects: a package needs a README with a quick start
and measured results, maybe docs; a business a website; a launch maybe a video
(`make-video`). Have a fresh agent try it as a newcomer; fix where it gets stuck.

End with a report: goals with states, measured numbers, what was not run, and
what needs a person.

## Needs the human's word

Publishing, posting, buying, creating a repo, making something public, merging.
One yes covers that kind of action from then on: record it. Before
posting in another project, read its rules; some ban AI-written text.
