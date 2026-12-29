---
title: "What causes a hydration mismatch, and how do you fix one?"
tags: [react, performance]
difficulty: hard
---

# Question

The console says that the server-rendered HTML didn't match the client. What is hydration doing at that point, what are the common causes, and why is `suppressHydrationWarning` rarely the answer?

# Answer

The server sends HTML so that the user sees content early. **Hydration** is React running the same components in the browser and attaching to the existing DOM. It builds its tree and adds event handlers, and expects the first client render to produce the same output as the server did.

When it doesn't, React can't trust the DOM. It throws away the server HTML up to the nearest `<Suspense>` boundary and renders that part again on the client. You lose the benefit of server rendering for it, and the user may see a flash. Some attribute differences aren't repaired at all.

**Common causes:**

1. **Values that differ by time or place:** `Date.now()`, `Math.random()`, or `toLocaleString()` with the server's locale and time zone.
2. **Branching on the environment:** `typeof window !== 'undefined' ? <A /> : <B />`.
3. **Browser-only data in the first render:** `localStorage`, `matchMedia`, window size.
4. **Invalid HTML nesting,** such as a `<div>` inside a `<p>`. The browser's parser moves elements, so the DOM differs before React even starts.
5. **Something else changed the HTML:** a browser extension, or a CDN that rewrites it.

**Fixes, by cause:**

**Generate it once and pass it down.** Compute the value on the server and send it as a prop. For ids, `useId` gives the same value on both sides.

**Make formatting explicit:**

```js
new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' }).format(date);
```

**Read browser state through `useSyncExternalStore`.** Its third argument is the value for the server and for hydration, and React renders again with the real one straight afterwards:

```jsx
const query = '(min-width: 800px)';

function subscribe(callback) {
  const media = window.matchMedia(query);
  media.addEventListener('change', callback);
  return () => media.removeEventListener('change', callback);
}

function useIsWide() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false
  );
}
```

For layout, CSS media queries avoid the problem completely, because the HTML is the same for every size.

**For themes,** the server doesn't know what's in `localStorage`. Keep the choice in a cookie that the server can read, or set a class on `<html>` with a tiny inline script before the first paint.

**`suppressHydrationWarning`** silences the warning on one element, one level deep. React then leaves the server's text in place, so the user may keep a wrong value. It fits something like a timestamp where the difference is expected and harmless.

**Debugging:** React 19 prints a diff of the mismatch. To tell whether an extension is at fault, try a private window. To see exactly what the server sent, use "View source", since the Elements panel shows the DOM after changes.
