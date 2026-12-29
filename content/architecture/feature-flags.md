---
title: "How would you design a feature flag system for a frontend app?"
tags: [architecture, tooling]
difficulty: medium
---

# Question

Walk through the design of a feature flag system: where flags live, how the client gets them, how you handle changing a flag mid-session.

# Answer

The pieces, in dependency order:

1. **Storage.** Flags need a writable source of truth: a hosted service (LaunchDarkly, Statsig, GrowthBook) or your own table. Optimize for write-then-read-many: writes are infrequent (someone toggling), reads are every request.

2. **Evaluation context.** A flag rarely means "on for everyone." It means "on for users matching {userId, country, plan, cohort}." The evaluator needs a context object. Decide upfront what fields are available and *never* leak PII into flag rules.

3. **Delivery to the client.** Three common shapes:

   | Shape | Pros | Cons |
   |---|---|---|
   | **Server-evaluated, baked into HTML** | Zero client latency, no flicker. | Requires SSR; flag changes need a re-render. |
   | **Client SDK fetches on boot** | Works for SPAs. | Adds a request before render; risk of layout flash. |
   | **Edge-evaluated cookie** | Cached at CDN, decided per user. | More moving parts; harder to debug. |

4. **Caching.** Bootstrap once per session, refresh on a fixed interval (30–60s) or via a websocket push. Don't refetch per render.

5. **Bucketing.** For percentage rollouts use a deterministic hash of `(userId, flagKey)` so a user sees the same value every visit. `crypto.subtle.digest` is fine; never use `Math.random()`.

A minimal client API:

```ts
const { value, isLoaded } = useFlag('checkout-redesign', { defaultValue: false });
```

Three rules that prevent most outages:

- **Always pass a default.** Every flag read assumes the service might be down. The default is what ships when nobody answers.
- **Type the flag keys.** A typo is a silent default. Generate a union from your flag config.
- **Clean up.** Every flag is debt. Pair the rollout PR with a cleanup ticket dated 4–6 weeks out. Old flags rot: code paths drift, and one branch breaks without anyone noticing.

Real-world failure modes:

- **Flicker.** Render the false branch, flags load, snap to true. Fix: SSR-evaluate, or render a skeleton until `isLoaded`.
- **Test pollution.** Tests inherit prod flags. Fix: a `FlagProvider` that takes overrides in test, no network calls.
- **Flag explosion.** 400 active flags, nobody knows what any of them do. Fix: tag each flag with `owner` and `expires_at`, auto-alert when expired.

For a small frontend team without a vendor, [GrowthBook](https://www.growthbook.io/) self-hosted plus a JSON file in S3 is a perfectly fine starting point.
