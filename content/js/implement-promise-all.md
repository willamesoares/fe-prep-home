---
title: "Implement `Promise.all` from scratch"
tags: [js]
difficulty: medium
---

# Question

Write `promiseAll(iterable)` with the same behaviour as `Promise.all`. Then explain how `allSettled`, `any` and `race` differ from it.

# Answer

```js
function promiseAll(iterable) {
  return new Promise((resolve, reject) => {
    const results = [];
    let pending = 0;
    let index = 0;

    for (const item of iterable) {
      const i = index++;
      pending++;
      Promise.resolve(item).then((value) => {
        results[i] = value;
        pending--;
        if (pending === 0) resolve(results);
      }, reject);
    }

    if (index === 0) resolve(results);
  });
}
```

**What an interviewer checks:**

- **Order.** Results follow the input order and not the order of completion, so assign by index. `results.push(value)` is the classic mistake.
- **Counting.** Checking `results.length` doesn't work. Setting index 2 first makes the length 3 while two slots are still empty.
- **Plain values.** `promiseAll([1, promise])` must work, so wrap each item in `Promise.resolve`.
- **Empty input** has to resolve with `[]`. Without the last line it would stay pending forever.
- **Any iterable,** such as a `Set` or a generator, and not only arrays. That's why it uses `for…of` and its own index.
- **Rejecting once.** The first rejection wins. Later calls to `reject` or `resolve` do nothing, because a promise settles only once.

`pending` can't reach zero early in the loop, because `then` callbacks always run asynchronously, after the loop is done.

**A rejection doesn't cancel the others.** The remaining requests keep running and their results are ignored. To stop them, pass an `AbortSignal` to each and abort it when the combined promise rejects.

**The other combinators:**

| Method | Resolves when | Rejects when |
|---|---|---|
| `all` | Every item fulfils | The first one rejects |
| `allSettled` | Every item has settled | Never because of an item |
| `any` | The first one fulfils | All reject, with an `AggregateError` |
| `race` | The first to settle fulfils | The first to settle rejects |

**Choosing:** `all` when you need everything, such as a user and their permissions. `allSettled` when parts are independent, such as dashboard widgets where one failure shouldn't hide the rest. `any` for redundant sources. `race` is often used for timeouts, though `AbortSignal.timeout(5000)` is better for `fetch` because it really stops the request.
