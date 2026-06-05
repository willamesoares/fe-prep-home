---
title: "Monorepo vs polyrepo for a frontend org — what's the real trade-off?"
tags: [architecture, tooling]
difficulty: medium
---

# Question

Your team has a web app, a marketing site, a design system, and three internal tools — all in separate repos. Someone proposes consolidating into a monorepo. What changes, and what doesn't?

# Answer

What a monorepo actually gives you:

- **Atomic cross-package changes.** Updating a design system component and every consumer in one PR is one commit, one review, one CI run.
- **Shared tooling config.** One ESLint, one tsconfig base, one CI definition. Drift across repos disappears.
- **Easier refactors.** Renaming a component or moving a util touches every call site at once. In polyrepo this is a multi-week migration.

What it doesn't give you (despite the hype):

- **Independent deploys.** You can have those in either layout. Per-package release pipelines work fine in a monorepo (Changesets, Nx affected, Turbo filters).
- **Smaller bundles.** Shipping is shipping. The monorepo doesn't change what ends up in the browser.
- **Less code.** People assume sharing happens automatically. It doesn't — you still have to extract and publish.

The real costs:

1. **Tooling complexity.** You need a task runner that understands the graph: Turborepo, Nx, or pnpm workspaces with custom scripts. Until your team is fluent, CI gets slower and weirder.
2. **Permission boundaries get fuzzy.** "Who can touch the design system" is harder to enforce. `CODEOWNERS` helps, branch protection helps more.
3. **Cloning gets heavy.** A 2GB repo with five years of history is no longer fun to clone. Sparse checkout and partial clone exist for a reason.
4. **Tool support varies.** Some tools (Renovate, Dependabot, Sentry, Vercel) handle monorepos well now. Some still don't.

When to choose monorepo:

- Tight coupling between packages (design system used by every app).
- Shared types you want to refactor together.
- One team, or several teams that need to refactor across each other's code regularly.

When polyrepo is fine:

- Repos that genuinely don't share code (marketing site in WordPress, app in React).
- Different release cadences and audiences.
- Strict isolation requirements (open-source repo next to proprietary code).

Don't migrate just to follow fashion. Migrate when your *pull request graph* shows the same change needs to land across multiple repos repeatedly.
