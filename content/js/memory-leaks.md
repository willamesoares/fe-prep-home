---
title: "How do you find and fix a memory leak in a single-page app?"
tags: [js, performance]
difficulty: hard
---

# Question

Users who keep your app open all day report that it gets slower. How do you confirm that it's a leak, what are the usual causes, and where do `WeakMap` and `WeakRef` fit in?

# Answer

JavaScript frees an object when nothing reachable refers to it. A leak is an object you're done with that something long-lived still refers to. Page loads used to hide these. An SPA that stays open for hours doesn't get that reset.

**Confirm it:**

1. In Chrome DevTools, open **Memory** and take a heap snapshot.
2. Do something that should leave nothing behind, such as opening and closing a dialog, 10 times.
3. Take a second snapshot (DevTools collects garbage first) and choose **Comparison**.
4. Look for objects whose count grew by 10. Searching for `Detached` shows DOM nodes that were removed from the page and are still in memory.
5. Select one and read **Retainers**, the chain of references that keeps it alive. The fix is somewhere on that chain.

Memory that grows and then levels off is probably a cache. A leak keeps growing with each repetition.

**Usual causes:**

- **Listeners on long-lived objects:** `window`, `document`, a socket, a store. The listener's closure keeps the component's data alive.

```jsx
useEffect(() => {
  const controller = new AbortController();
  const { signal } = controller;
  window.addEventListener('resize', onResize, { signal });
  window.addEventListener('scroll', onScroll, { signal, passive: true });
  return () => controller.abort(); // removes both
}, [onResize, onScroll]);
```

- **Intervals and subscriptions** never cleared.
- **Caches without a limit,** such as a module-level `Map` that only grows. Add a maximum size or an expiry.
- **Third-party widgets** (charts, maps, editors) that need `destroy()` called.
- **DOM references** held in variables or arrays after the node is removed. One reference to a child keeps its whole detached tree.
- **Logged objects.** With DevTools open, anything passed to `console.log` stays in memory.

A listener on an element that itself becomes unreachable isn't a leak. Both are collected together.

**`WeakMap`** holds its keys weakly. When the key is collected, the entry goes too. Use it to attach data to an object you don't own:

```js
const metadata = new WeakMap();

function track(element, info) {
  metadata.set(element, info); // gone when the element is
}
```

Keys must be objects or non-registered symbols, and you can't list the entries, because the contents would depend on when garbage collection ran.

**`WeakRef`** lets you hold an object without keeping it alive, and `FinalizationRegistry` tells you some time after it was collected. The timing is up to the engine and the callback may never run, so never use them for required cleanup. An optional cache is a reasonable use. If you reach for them to fix a leak, first look for the missing cleanup.
