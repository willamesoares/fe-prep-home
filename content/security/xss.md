---
title: "What kinds of XSS exist, and what does React protect you from?"
tags: [security, react]
difficulty: medium
---

# Question

React escapes values in JSX. Which cross-site scripting holes can a React app still have, and how do you close them?

# Answer

XSS means an attacker gets their script to run on your origin. It can then read anything the page can read and send requests as the user.

- **Stored:** the payload is saved, for example in a comment, and served to everyone who views it.
- **Reflected:** the payload is in the request, usually the URL, and the server echoes it into the HTML.
- **DOM-based:** client code takes untrusted input and puts it in a dangerous place, with no server involved.

**What React does:** `{value}` in JSX is set as text or as an attribute value, so `<img onerror=…>` in a comment shows up as text.

**What it leaves open:**

1. **`dangerouslySetInnerHTML`**, and any direct `ref.current.innerHTML = …`. Sanitize at the point where you render:

```jsx
import DOMPurify from 'dompurify';

<div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(html) }} />
```

2. **URLs.** `<a href={user.website}>` with `javascript:…` is a script that runs on click. React 19 replaces `javascript:` URLs with one that throws, and older versions only warn. Allow the protocols you want instead of blocking bad ones:

```js
function safeUrl(input) {
  try {
    const url = new URL(input, window.location.origin);
    return ['http:', 'https:', 'mailto:'].includes(url.protocol) ? url.href : undefined;
  } catch {
    return undefined;
  }
}
```

3. **Data embedded in server-rendered HTML.** `<script>window.__STATE__ = ${JSON.stringify(state)}</script>` breaks if a string in `state` contains `</script>`. Escape `<` as `\u003c`, or use a serializer built for this.

4. **Spreading untrusted objects as props.** `<div {...fromApi} />` lets the data set `dangerouslySetInnerHTML`.

5. **Third-party scripts and dependencies.** They run with the same rights as your own code.

**Second layers, for when something slips through:**

- A **Content Security Policy** that blocks inline scripts without a nonce.
- **Trusted Types** (`require-trusted-types-for 'script'`), which makes `innerHTML` and similar sinks throw when given a plain string. All major browsers have supported it since February 2026.
- **`HttpOnly` session cookies**, so a script can't copy the session elsewhere. It can still act as the user while the page is open.

Sanitize on output, even if you also validate on input. The right escaping depends on where the value ends up, and the code that saves it doesn't know that.
