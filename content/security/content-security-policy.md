---
title: "How would you roll out a strict Content Security Policy on an existing app?"
tags: [security, architecture]
difficulty: hard
---

# Question

You're asked to add a CSP to a production app with analytics, a tag manager and some inline scripts. What policy would you aim for, and how do you get there without breaking the site?

# Answer

The aim is that injected markup can't run script. Policies that list allowed hosts tend to fail at this, because a large CDN on the list usually hosts something an attacker can use. A **strict CSP** trusts individual scripts instead, by nonce or hash:

```
Content-Security-Policy:
  script-src 'nonce-{random}' 'strict-dynamic';
  object-src 'none';
  base-uri 'none';
  frame-ancestors 'self';
```

- **`'nonce-…'`**: only `<script nonce="…">` tags with the matching value run. The server generates a new unpredictable value for every response.
- **`'strict-dynamic'`**: scripts loaded by a trusted script are trusted too. This is what lets a tag manager or a bundler load its chunks. Host lists in `script-src` are ignored when it is present.
- **`base-uri 'none'`** stops an injected `<base>` tag from redirecting your relative script URLs.
- **`frame-ancestors`** controls who can embed you, which protects against clickjacking.

**Rollout:**

1. **Report first.** Send the policy as `Content-Security-Policy-Report-Only` with a reporting endpoint. Nothing is blocked and you collect violations.
2. **Sort the reports.** Browser extensions cause many of them. Group by directive and source, and look for your own code.
3. **Fix what's yours.** Inline handlers such as `onclick="…"` and `javascript:` URLs never work with nonces, so move them to `addEventListener`. Find what uses `eval`, often an old template library, and replace it before reaching for `'unsafe-eval'`.
4. **Enforce the policy, and keep a stricter one in report-only** beside it. Browsers apply both headers, so you can tighten in steps.
5. **Add `require-trusted-types-for 'script'`** later, starting in report-only again. It covers DOM XSS sinks such as `innerHTML`.

**The trade-off to raise: nonces and caching.** A nonce must be different for each response, so fully static HTML on a CDN can't use one unless something at the edge rewrites it. For a static site, use **hashes** of the inline scripts, computed at build time:

```
script-src 'sha256-{base64 hash}' 'strict-dynamic';
```

**Limits:** the tag manager can still load whatever its admins configure, and `'strict-dynamic'` extends trust to all of it. Access to that tool needs the same control as access to deploys. CSP is also a second layer, so output escaping and sanitizing still come first.
