---
title: "Clicking a filter takes 600 ms to respond. How do you find and fix a bad INP?"
tags: [performance, js]
difficulty: hard
---

# Question

Real-user data shows an INP of 600 ms on your product list. Walk through how you'd find the cause and which fixes you'd consider.

# Answer

**INP** (Interaction to Next Paint) measures from a click, tap or key press to the next frame shown. It reports roughly the worst interaction of the visit. Good is 200 ms or less, and poor is over 500 ms, at the 75th percentile of visits.

**An interaction has three parts, and each has different fixes:**

1. **Input delay:** the main thread was busy when the user clicked.
2. **Processing:** your event handlers ran.
3. **Presentation delay:** rendering, layout and paint until the frame appeared.

**1. Find out which interaction and which part.** The `web-vitals` library reports this from real users:

```js
import { onINP } from 'web-vitals/attribution';

onINP(({ value, attribution }) => {
  const { interactionTarget, inputDelay, processingDuration, presentationDelay } = attribution;
  navigator.sendBeacon('/vitals', JSON.stringify({
    value, interactionTarget, inputDelay, processingDuration, presentationDelay,
  }));
});
```

**2. Reproduce it** in the Performance panel with CPU slowdown. Developer laptops are far faster than the phones where this happens.

**3. Fix the largest part.**

**Input delay:** usually startup work, such as hydration, or third-party scripts. Load less JavaScript, delay what isn't needed, and break up long tasks.

**Processing:** do the visible change first and let the browser paint before the rest:

```js
button.addEventListener('click', async () => {
  showSelected(button);
  await yieldToMain();
  applyFilter();
  sendAnalytics();
});

function yieldToMain() {
  if (globalThis.scheduler?.yield) return scheduler.yield();
  return new Promise((resolve) => setTimeout(resolve, 0));
}
```

A task over 50 ms counts as a **long task**. Yielding splits it so that input can be handled in between. `await Promise.resolve()` doesn't help, because microtasks run before the browser gets control back. `scheduler.yield()` also puts the rest of your work ahead of other queued tasks. Safari doesn't have it as of December 2026, so keep the fallback.

For heavy calculations, use a Web Worker. Remember that copying large data to and from it takes time too.

**Presentation delay:** too much DOM or too much rendering. For a product list this is my first guess. Virtualize the list or use `content-visibility: auto`, avoid re-rendering cards that didn't change, and avoid forced layout. In React, `startTransition` lets the checkbox update first and renders the list without blocking.

**What doesn't count:** time waiting for the network after the frame is painted. A spinner shown within 100 ms gives a good INP even if the data takes 2 seconds. So a good INP isn't proof that the feature feels fast.

**4. Verify with field data,** because lab tools can't know what users will click. Then add an alert on the 75th percentile, so that the next regression is noticed.
