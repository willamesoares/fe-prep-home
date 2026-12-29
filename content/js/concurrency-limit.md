---
title: "Run async tasks with a concurrency limit"
tags: [js, performance]
difficulty: hard
---

# Question

You have 500 images to upload and want at most 5 requests running at any time. Write `mapLimit(items, limit, fn)`, which returns the results in order. Why isn't splitting the list into chunks of 5 good enough?

# Answer

Start a fixed number of **workers**. Each one takes the next item from a shared position until none are left:

```js
async function mapLimit(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;

  async function worker() {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i], i);
    }
  }

  const workers = Array.from({ length: Math.min(limit, items.length) }, worker);
  await Promise.all(workers);
  return results;
}
```

```js
const urls = await mapLimit(files, 5, (file) => upload(file));
```

There is no race on `next`. JavaScript runs one piece of code at a time, and nothing can interrupt between reading `next` and increasing it, because there is no `await` in between.

**Why not chunks?**

```js
for (let i = 0; i < items.length; i += 5) {
  await Promise.all(items.slice(i, i + 5).map(fn));
}
```

Every chunk waits for its slowest item. If one upload takes 10 seconds and four take 1, four slots sit idle for 9 seconds. Workers pick up the next item as soon as they are free.

**Why not `Promise.all(items.map(fn))`?** `map` calls `fn` for all 500 items immediately. `Promise.all` only waits; it doesn't start or control anything. To limit concurrency you have to hold *functions* or items, because a promise you already have is already running.

**Errors.** In the version above, the first failure rejects the result, but the other workers keep taking items. Decide what you want:

```js
// Stop taking new work after the first failure
let failed = false;

async function worker() {
  while (!failed && next < items.length) {
    const i = next++;
    try {
      results[i] = await fn(items[i], i);
    } catch (error) {
      failed = true;
      throw error;
    }
  }
}
```

For uploads you probably want to continue and collect failures. Have `fn` catch its own error and return `{ ok: false, error }`, then offer to retry those.

**Follow-up questions to expect:**

- **Retries:** wrap `fn` with exponential backoff and random jitter, and respect `Retry-After` on a 429.
- **Cancelling:** accept an `AbortSignal`, check it in the loop, and pass it to `fn`.
- **Rate limits are a different thing.** "5 at a time" and "5 per second" aren't the same. With fast requests, 5 at a time can be 100 per second.
- **What number?** Over HTTP/1.1 browsers open about 6 connections per origin, so a higher limit only moves the queue into the browser. Over HTTP/2 the limit protects your server and the device's memory.
