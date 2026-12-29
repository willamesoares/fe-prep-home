---
title: "When are micro-frontends worth it?"
tags: [architecture, performance]
difficulty: hard
---

# Question

Your CTO read a blog post and wants to split the app into micro-frontends. What questions do you ask before agreeing, and what does adoption actually cost?

# Answer

Micro-frontends solve **one** problem well: letting independent teams ship to the same URL without coordinating releases. If you don't have that problem, you'll pay the cost and get none of the benefit.

Questions to ask first:

1. **How many teams own the frontend?** One team: don't. Two teams: probably don't. Four-plus teams blocked on each other's release trains: maybe.
2. **Are deploys actually blocked today?** If the bottleneck is code review or QA, splitting the bundle won't help. Fix the process first.
3. **Is the design system shared?** If yes, you'll need a versioning strategy across remotes or you'll get visual drift within hours.
4. **Can you tolerate a larger payload?** Each remote ships its own React, router, and vendor chunks unless you share them, and sharing is fragile across versions.

What it costs:

- **Two layers of bundling.** Module federation, import maps, or single-spa. Pick one and learn its failure modes.
- **Cross-remote state is hard.** Auth, routing, theme: every shared concern needs a contract. Event buses get messy fast.
- **Independent deploys ≠ independent design.** You still need a shared component library or every section looks like a different product.
- **Observability fragments.** A single user click can flow through three remotes; tracing it is a project on its own.

Try these first:

- **Monorepo with code ownership** (`CODEOWNERS` + branch rules). Same independence at the *review* layer without the runtime cost.
- **Trunk-based development with feature flags.** Teams ship to main behind flags, never blocked. See [How would you design a feature flag system for a frontend app?](/q/architecture/feature-flags/).
- **Module boundaries within one app.** Enforced by ESLint rules and folder structure.

In short, micro-frontends fix an organizational problem. Adopt them when coordinating releases between teams costs you more than the extra runtime and tooling will.
