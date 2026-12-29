---
title: "What's the difference between transpiling and polyfilling?"
tags: [tooling, js]
difficulty: medium
---

# Question

Your app also has to run in some old smart TV browsers. The source uses `??=`, `Object.groupBy` and `IntersectionObserver`, and those browsers have none of them. What does the build tool handle, and what do you have to add yourself?

# Answer

**Transpiling rewrites syntax.** An old browser can't even parse a new operator, so the whole file fails with a `SyntaxError` before any line runs. The fix has to happen at build time:

```js
// source
options.retries ??= 3;

// output for an older target
options.retries ?? (options.retries = 3);
```

**Polyfilling adds missing APIs at runtime.** `Object.groupBy` is a plain function call. It parses anywhere and throws a `TypeError` where the function doesn't exist. A polyfill defines it:

```js
if (!Object.groupBy) {
  Object.groupBy = (items, getKey) => {
    const groups = Object.create(null);
    let index = 0;
    for (const item of items) {
      (groups[getKey(item, index++)] ??= []).push(item);
    }
    return groups;
  };
}
```

| In the source | Kind | Handled by |
|---|---|---|
| `??=`, `?.`, class fields | Syntax | The build tool, from your target |
| `Object.groupBy`, `Array.prototype.at` | JavaScript API | A polyfill, for example from `core-js` |
| `IntersectionObserver`, `<dialog>` | Browser API | A specific polyfill, or a fallback |

**esbuild, TypeScript and Vite's default build handle syntax only.** This surprises people: `"target": "es2020"` compiles, and the page still crashes on a missing method. TypeScript's `lib` setting only controls which APIs it believes exist. Babel's preset-env can add `core-js` imports based on what you use, and Vite has a plugin for legacy browsers.

**Some things can't be done at all.** `Proxy` can't be fully polyfilled, because it intercepts operations that old engines don't expose. `BigInt` operators can't be transpiled in a practical way.

**Setting the target:** a Browserslist query such as `baseline widely available` or `last 2 years` keeps tools in agreement. Not every tool reads it, so check yours. Base it on your own traffic. Each older browser you support makes the bundle larger for everyone.

**For features that only improve the experience, detect and fall back:**

```js
if ('IntersectionObserver' in window) {
  observeImages();
} else {
  loadAllImages();
}
```

**Two mistakes to avoid:** shipping polyfills from libraries that change globals behind your back (a library should document what it needs and leave polyfills to the app), and skipping `node_modules` when transpiling, since a dependency may ship syntax newer than your target.
