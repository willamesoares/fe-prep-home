---
title: "What is the BFF (Backend-for-Frontend) pattern, and when is it worth a whole service?"
tags: [architecture, performance]
difficulty: medium
---

# Question

The mobile team wants different fields than the web team. The web team wants one call instead of seven. Someone says "we need a BFF." What does that mean and what does it cost?

# Answer

A **Backend-for-Frontend** is a thin server, owned by the frontend team, that sits between the client and your backend services. Its job is to shape data for *one specific client* — not to host business logic.

```
mobile app  ──► mobile BFF  ──┐
                              ├──► auth service
web app     ──► web BFF    ──┤──► catalog service
                              └──► pricing service
```

What it solves:

- **Over-fetching / under-fetching.** REST endpoints designed for one consumer rarely fit a second. BFF can return exactly what one screen needs.
- **Latency from N+1 calls.** Six round trips from a phone over 3G is brutal. One round trip from the BFF on the same network as your services is cheap.
- **Auth/secret handling.** API keys, OAuth refresh, signed requests live server-side — never in the client bundle.
- **Versioning.** Mobile clients shipped two years ago still call the BFF. The BFF translates to whatever the current backend looks like.

When you don't need one:

- You already have **GraphQL** or **tRPC**. They solve the shape-of-data problem more directly. A GraphQL gateway *is* a BFF.
- You have one client and your backend already returns what it needs. Don't add a hop for nothing.
- Your team can't operate a service (no on-call, no observability). A BFF you can't debug at 2am is worse than no BFF.

Practical guidance:

- **Keep it boring.** A BFF is a translator, not a place for business logic. Logic in the BFF tends to drift from logic in the real services.
- **Own it like a service.** Logs, metrics, error budgets, runbooks. "It's just a thin layer" is how thin layers turn into critical paths nobody understands.
- **Cache aggressively.** Most BFF responses are derivable from upstream. Cache at the BFF, not the client.
- **Pick the right runtime.** Edge runtimes (Cloudflare Workers, Vercel Functions) are well-suited — they're stateless, geographically close to users, and cheap to scale.

The lazy alternative: a Next.js / Remix / Nuxt app with API routes. You get BFF semantics without operating a separate service. Many teams should start there and only extract when ownership warrants it.
