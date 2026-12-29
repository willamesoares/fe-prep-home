---
title: "What does CORS protect, and when does the browser send a preflight?"
tags: [security, js]
difficulty: medium
---

# Question

A `fetch` from `https://app.example` to `https://api.example` fails with a CORS error, but the same request works in `curl`. Why? What triggers an `OPTIONS` request, and how do you allow cookies?

# Answer

The **same-origin policy** stops a page from reading responses from another origin (scheme, host and port). **CORS** is how a server opts out of that restriction for chosen origins. The browser enforces it, so `curl`, which has no page to protect the user from, never sees it.

The server grants access with a response header:

```
Access-Control-Allow-Origin: https://app.example
Vary: Origin
```

`Vary: Origin` matters when you echo different origins back. Without it, a shared cache can serve one origin's header to another.

**Simple requests go straight out.** They are the ones an HTML form could already make: `GET`, `HEAD` or `POST`, only basic headers, and a `Content-Type` of `text/plain`, `multipart/form-data` or `application/x-www-form-urlencoded`. The server processes the request even if the browser then refuses to let the page read the response.

**Anything else gets a preflight:** a method such as `PUT` or `DELETE`, a header such as `Authorization`, or `Content-Type: application/json`. The browser first asks:

```
OPTIONS /users/1
Origin: https://app.example
Access-Control-Request-Method: PUT
Access-Control-Request-Headers: content-type
```

The server must answer with a success status and matching `Access-Control-Allow-Methods` and `Access-Control-Allow-Headers`. `Access-Control-Max-Age` lets the browser cache the answer, up to a cap each browser sets.

**Cookies need agreement from both sides:**

```js
fetch('https://api.example/me', { credentials: 'include' });
```

The response needs `Access-Control-Allow-Credentials: true` and an exact origin. `*` is rejected when credentials are involved. `SameSite` still applies too, so a cookie for a different site must be `SameSite=None; Secure`.

**Common mistakes:**

- **Using `mode: 'no-cors'` to make the error go away.** You get an opaque response with a status of 0 and no readable body.
- **Reflecting any `Origin` with credentials allowed.** Every website can then read your users' data.
- **Treating CORS as access control.** It limits which pages can read responses in a browser. The API still has to authenticate and authorize every request.
- **Missing headers on errors.** If a proxy returns a 502 without CORS headers, the console reports a CORS error and hides the real one. Look at the status in the Network panel first.

In development, a dev server proxy avoids the issue by making requests same-origin.
