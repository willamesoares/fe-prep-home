---
title: "Fast typing shows results for an old query. What's happening, and how do you fix it?"
tags: [js, react]
difficulty: medium
---

# Question

This effect sometimes shows the results of a previous search. Explain why, and fix it.

```jsx
useEffect(() => {
  fetch(`/api/search?q=${query}`)
    .then((res) => res.json())
    .then(setResults);
}, [query]);
```

# Answer

It's a **race condition**. Typing "re" and then "react" sends two requests, and nothing guarantees that the answers come back in the same order. If "re" is slower, its response arrives last and overwrites the right one.

Debouncing makes this rarer and doesn't remove it, since two requests can still overlap.

**Fix: cancel the old request in the effect's cleanup.**

```jsx
useEffect(() => {
  const controller = new AbortController();

  async function search() {
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`, {
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(`Search failed: ${res.status}`);
      const data = await res.json();
      if (!controller.signal.aborted) setResults(data);
    } catch (error) {
      if (!controller.signal.aborted) setError(error);
    }
  }

  search();
  return () => controller.abort();
}, [query]);
```

React runs the cleanup before the next effect, so only the latest request can set state.

- **Aborting rejects the promise** with an `AbortError`. It isn't a failure, so don't show it to the user. Checking `signal.aborted` covers that.
- **The check before `setResults`** also covers async work that ignores the signal.
- `encodeURIComponent` fixes a second bug: a query containing `&` would break the URL.
- `fetch` doesn't reject on a 404 or 500, so check `res.ok`.

**Aborting is about the client.** The server may already have done the work. For a search that's fine. For a payment, aborting doesn't undo anything, and you need idempotency keys.

**An alternative without aborting** is a flag, `let ignore = false`, set to `true` in the cleanup. It fixes the race too, and is useful when the API takes no signal. The old request still uses bandwidth.

**Combining signals,** for example the cleanup with a timeout:

```js
const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(5000)]);
```

A timeout rejects with a `TimeoutError`, which you do want to show.

**In a real app,** a library such as TanStack Query handles this by storing results under the query key. A late response for "re" goes into the cache entry for "re" and never reaches the screen that shows "react".
