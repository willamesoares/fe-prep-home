---
title: "How do you test code that depends on timers and debouncing?"
tags: [testing, js]
difficulty: medium
---

# Question

A search input waits 300 ms after the last keystroke before calling `onSearch`. How do you test that without real waiting? What commonly goes wrong with fake timers?

# Answer

Replace the clock, then move it forward yourself. With Vitest (Jest's API is nearly the same):

```js
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { debounce } from './debounce';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

test('calls once, 300 ms after the last call', () => {
  const fn = vi.fn();
  const debounced = debounce(fn, 300);

  debounced('r');
  vi.advanceTimersByTime(200);
  debounced('re');
  vi.advanceTimersByTime(299);
  expect(fn).not.toHaveBeenCalled();

  vi.advanceTimersByTime(1);
  expect(fn).toHaveBeenCalledTimes(1);
  expect(fn).toHaveBeenCalledWith('re');
});
```

Checking at 299 ms and again at 300 ms tests the delay itself. Running all timers at once would pass with any delay.

**What goes wrong:**

- **Promises don't advance with the clock.** If a timer callback awaits something, the code after the `await` runs in a microtask, which the synchronous methods don't wait for. Use the async versions:

```js
await vi.advanceTimersByTimeAsync(300);
```

- **`user-event` hangs.** It waits between key presses with `setTimeout`, which is now fake. Tell it how to move the clock:

```js
const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
```

- **State updates outside `act`.** If a timer sets React state, wrap the advance in `act(() => …)`.
- **Endless loops.** `vi.runAllTimers()` never finishes with an interval that keeps going, and the runner aborts it. Use `runOnlyPendingTimers()` or advance by a fixed time.
- **Fake timers leaking.** Without `useRealTimers()` in `afterEach`, a later test in the same file can hang for no visible reason.

**Dates:** `vi.setSystemTime(new Date('2027-02-28T23:59:00Z'))` fixes `Date.now()`. Run tests with a fixed `TZ` as well, or a date test can pass on your laptop and fail in CI.

**When not to use fake timers:** in a component test where the debounce is incidental, `await screen.findByText(…)` waits up to a second by default, so a real 300 ms delay is fine and the test is simpler. In end-to-end tests, prefer real time and web-first assertions.

**A design option:** if timing logic is hard to test, separate it. A pure function that takes `now` as an argument needs no fake clock.
