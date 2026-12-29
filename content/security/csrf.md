---
title: "How does a CSRF attack work, and is `SameSite` enough to stop it?"
tags: [security]
difficulty: medium
---

# Question

Your app uses a session cookie. How could another website make a logged-in user change their email address in your app? Which defences would you put in place?

# Answer

Browsers attach cookies based on where a request is **going**. An attacker's page can contain:

```html
<form action="https://app.example/account/email" method="POST">
  <input name="email" value="attacker@evil.example" />
</form>
<script>document.forms[0].submit();</script>
```

If the session cookie is sent along, the server sees a valid logged-in request. The attacker can't read the response, because of the same-origin policy, but the change has already happened.

**`SameSite` controls when the cookie goes along with cross-site requests:**

- `Strict`: never. Following a link from an email to your app also arrives logged out.
- `Lax`: only on top-level navigations with a safe method such as GET. This stops the form above.
- `None`: always, and it requires `Secure`.

**Why it isn't enough alone:**

- `Lax` still sends the cookie on GET navigations, so any GET endpoint that changes data is open.
- "Site" means the registrable domain. A compromised `blog.example.com` is same-site with `app.example.com`.
- Defaults differ. Chrome treats a cookie with no `SameSite` as `Lax`, but Firefox and Safari don't, so set it explicitly.

**What to put in place:**

1. **Never change state on GET.**
2. **A CSRF token or a custom header.** With a token, the server gives the page a secret value and requires it back on each write. For a `fetch`-only API, requiring a header such as `X-CSRF-Protection: 1` works too: an HTML form can't add headers, and a cross-origin `fetch` that adds one triggers a CORS preflight that your server refuses.
3. **Check where the request came from.** Browsers send `Sec-Fetch-Site`, which page scripts can't forge. Reject writes marked `cross-site`, and fall back to comparing `Origin` when the header is missing.
4. **`SameSite=Lax` or `Strict`**, as an extra layer.
5. **Ask for the password again** for changes such as email or payout details.

Most server frameworks ship this protection, so check whether it's on before writing your own.

**Two related points:** an API that authenticates only with an `Authorization` header isn't open to classic CSRF, because browsers don't attach that header by themselves. And XSS defeats every defence here, since the attacker's script runs on your own origin.
