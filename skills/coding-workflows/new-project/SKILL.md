---
name: new-project
description: Use when starting a brand-new project or repository from scratch. Triggers on "create a new project", "spin up a new app", "scaffold a new repo", "start a new Effect project", "start a new Next.js project". Scaffolds from a personal monorepo template, Effect by default and Next.js only when asked, and runs the standard bootstrap.
version: 2.0.0
---

# New Project

Scaffold a new project from a personal monorepo template.

## Pick the template

Use the Effect template unless the user names Next.js. Do not pick Next.js because the project sounds like a website or needs React: the Effect template renders web apps too.

| Template | Use when | Stack |
| --- | --- | --- |
| [`Mark-Life/effect-monorepo`](https://github.com/Mark-Life/effect-monorepo) | Default | Bun, Effect v4, Effect UI with SSR, Alchemy deploy to Cloudflare, Oxlint/Oxfmt, tsrs |
| [`Mark-Life/netxjs-monorepo`](https://github.com/Mark-Life/netxjs-monorepo) | The user says Next.js | Bun, Next.js, shadcn/ui, Turborepo, Oxlint/Oxfmt, tsrs |

The Next.js repo name is spelled `netxjs-monorepo`. Keep that spelling.

## Steps

Replace `<project-name>` with the project name and `<template>` with the repo from the table. Run from the directory where the project folder should live.

```bash
gh repo create <project-name> --template <template> --private --clone
cd <project-name>
bun install
bun run upgrade
```

`bun run upgrade` moves dependencies to their latest versions and runs lint fixes:

- **Effect template:** bumps `effect`, the `@effect/*` packages and `alchemy` together. It stops if the new `effect` is outside the range that alchemy accepts.
- **Next.js template:** updates Next.js and refreshes all shadcn/ui components.

After the upgrade, run `bun run check`, `bun run typecheck` and `bun run build`. Report any failure to the user.

## Notes

- `--clone` clones into the current directory. The new repo is **private**.
- Read the new project's `AGENTS.md` before you write code: it lists the layout, commands and rules.
