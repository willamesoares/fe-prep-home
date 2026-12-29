---
title: "You import one function from a library and the whole library ends up in the bundle. Why?"
tags: [tooling, performance]
difficulty: hard
---

# Question

Explain how tree shaking works and what stops it. How would you investigate this case?

# Answer

**Tree shaking** is dead code removal across modules. ES module imports and exports are static, so a bundler can build the graph without running anything, mark the exports that are used, and drop the rest.

It may only drop code when that can't change behaviour. If the bundler isn't sure that a statement has no **side effects**, it keeps it. Most failures come from that.

**What stops it:**

1. **CommonJS.** `require` and `module.exports` are ordinary runtime code, and exports can be computed. Bundlers can analyze simple cases, but the result is much weaker than with ES modules.
2. **Side effects at the top level of a module:**

```js
export const registry = createRegistry();        // a call: might do anything
Array.prototype.last = function () { /* … */ };  // clearly a side effect
export const Button = withTheme(ButtonBase);     // a call: might do anything
```

   `/* @__PURE__ */` before a call tells the bundler that it can be removed if the result isn't used.

3. **No `sideEffects` field.** When you import from a barrel file (`index.js` that re-exports everything), the bundler must keep every re-exported module that might have side effects. `"sideEffects": false` in `package.json` promises that unused modules can be skipped entirely. List the exceptions:

```json
{ "sideEffects": ["*.css", "./src/polyfills.js"] }
```

   Forgetting the CSS there makes styles disappear in production builds only, which is an unpleasant bug to find.

4. **One big object.** `export default { debounce, throttle, … }` is a single value. Bundlers generally keep all of it, and classes have the same problem with unused methods.
5. **Your own transpiler settings.** If TypeScript or Babel turns modules into CommonJS before the bundler sees them, nothing can be shaken. Use `"module": "esnext"` or `"preserve"`.

**How I'd investigate:**

1. Open the bundle in an analyzer (`rollup-plugin-visualizer`, `webpack-bundle-analyzer`) and confirm what is included.
2. Look at the library's `package.json`: does it have an ESM entry in `exports` or `module`, and a `sideEffects` field?
3. Build a file with only that one import. If the library is still large, the problem is in the library. If it's small, something else in your app imports more.
4. Find out who imports it. A dependency of a dependency may use the CommonJS version, and then you ship both.

**Fixes, in order of preference:** use a version or alternative that ships ES modules (`lodash-es` for `lodash`), import from a subpath (`lodash/debounce`), load it lazily, or write the ten lines yourself.

Then add a **bundle size check in CI**. Otherwise the next import brings it back without anyone noticing.
