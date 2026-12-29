---
title: "Should you ship source maps to production?"
tags: [tooling, security]
difficulty: medium
---

# Question

An error report from production says `TypeError at a.js:1:48213`. How do source maps help, and what are the risks of deploying them?

# Answer

A source map is a JSON file that links positions in the built file to positions in the original source. With it, `a.js:1:48213` becomes `Checkout.tsx:88` with the original names. The built file points to it in a last-line comment:

```js
//# sourceMappingURL=a.js.map
```

**They cost users nothing in speed.** Browsers fetch maps only when DevTools is open. The exception is an **inline** map, embedded in the file as a data URL, which can make it several times larger. Those are for development only.

**The real question is who may read your source.** Most maps include `sourcesContent`, the full original files with comments.

| Option | Result |
|---|---|
| **Public maps** | Easiest to debug, and anyone can read the original source |
| **Hidden maps** | No comment in the bundle. You upload the maps to your error tracker and don't deploy them. |
| **No maps** | Production errors are nearly unreadable |

I'd choose **hidden maps** for most commercial apps. In Vite that is `build.sourcemap: 'hidden'`. The pipeline is:

1. Build with hidden source maps.
2. Upload them to the error tracker with the release version.
3. **Delete the `.map` files** before deploying. Hidden maps aren't referenced, but anyone who guesses `a.js.map` can still download one that is there.
4. Deploy.

**Keep the security argument in proportion.** Minified code is already public and can be read with some effort. Hiding maps protects comments, structure and names. It doesn't protect secrets, because an API key in frontend code is exposed with or without a map. If a map would reveal something dangerous, the bundle already does.

For open source or internal apps, public maps are fine and make life easier.

**When stack traces are still wrong:**

- The uploaded map is from a different build. File hashes or a debug id tie them together, so upload from the same build that you deploy.
- A step after bundling changed the file, such as a CDN that minifies again, and shifted the positions.
- A tool in the chain dropped the map it was given. Each step (TypeScript, then the bundler, then the minifier) has to read the previous one's map.
