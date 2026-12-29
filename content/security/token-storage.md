---
title: "Where should a single-page app keep its access tokens?"
tags: [security, architecture]
difficulty: hard
---

# Question

Your SPA signs users in with OAuth. Compare keeping tokens in `localStorage`, in memory, and in a cookie. What would you choose for an app that handles sensitive data?

# Answer

The threat that separates the options is **XSS**: what can an attacker do once their script runs on your origin?

| | Script can read it | Survives reload | CSRF risk |
|---|---|---|---|
| `localStorage` | Yes, at any time | Yes | No |
| In memory | Harder, but possible | No | No |
| `HttpOnly` cookie | No | Yes | Yes, needs a defence |

- **`localStorage`** is the easiest to steal. One line of script sends the token away, and it can be used from anywhere until it expires.
- **In memory** (a closure or a Web Worker) removes the easy read. The script can still patch `fetch`, or start a new silent authorization flow and get its own tokens.
- **An `HttpOnly` cookie** can't be read by script. The attacker can still send requests from the victim's browser while the page is open, but can't take the credential away.

No storage choice makes an app safe against XSS. The realistic goal is to limit the damage to the time the page is open.

**For sensitive data, use a Backend for Frontend (BFF).** The server does the OAuth exchange, keeps the access and refresh tokens, and gives the browser only a session cookie:

```
Set-Cookie: __Host-session=…; Path=/; Secure; HttpOnly; SameSite=Strict
```

The SPA calls the BFF, which attaches the token and forwards the request. The IETF's best practice for browser-based apps (RFC 10017, August 2026) recommends this pattern for business and sensitive applications.

What it costs: a server to run, one more hop on API calls, session storage, and CSRF protection, because cookies are sent automatically.

**If there can't be a backend:**

- Use the authorization code flow with PKCE. The implicit flow is no longer recommended.
- Keep access tokens in memory and make them last minutes.
- Refresh tokens need rotation, so that reuse of an old one is detected and the session revoked, or sender-constraining with DPoP. Give them a maximum lifetime as well.
- Put the effort into preventing XSS: strict CSP, few third-party scripts, sanitized HTML.

**Also mention logout.** With tokens in the browser, logging out deletes your copy, but a stolen token works until it expires. With server-side sessions you can end the session at once.
