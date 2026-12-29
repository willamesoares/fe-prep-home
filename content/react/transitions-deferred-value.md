---
title: "When would you use `useTransition` and when `useDeferredValue`?"
tags: [react, performance]
difficulty: hard
---

# Question

Typing in a filter box is slow, because each keystroke re-renders a list of 5,000 rows. How do these two hooks help? What do they not fix?

# Answer

Both mark an update as **not urgent**. React then renders it in the background, can interrupt that render when something urgent such as a key press comes in, and starts again with the newer value.

**`useDeferredValue`** works on a value. Use it when you receive the value and don't control the state update:

```jsx
function Search({ items }) {
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const isStale = query !== deferredQuery;

  return (
    <>
      <input value={query} onChange={(e) => setQuery(e.target.value)} />
      <div style={{ opacity: isStale ? 0.6 : 1 }}>
        <Results items={items} query={deferredQuery} />
      </div>
    </>
  );
}

const Results = memo(function Results({ items, query }) { /* slow list */ });
```

On each keystroke React first renders with the old `deferredQuery`, so the input updates at once. Then it renders again in the background with the new one.

**`memo` is required here.** Without it, `Results` re-renders in the urgent pass as well, with the same old query, and nothing gets faster. React Compiler adds the memoization for you.

**`useTransition`** wraps the update itself. Use it when you own the state setter, and when you need a pending flag:

```jsx
const [isPending, startTransition] = useTransition();

function selectTab(next) {
  startTransition(() => setTab(next));
}
```

If the new tab suspends, a transition keeps the old one on screen instead of replacing it with a fallback. Since React 19 the function can be async, and `isPending` stays true until it finishes. State updates after an `await` currently need another `startTransition` around them.

**Don't put the input's own state in a transition.** `startTransition(() => setQuery(e.target.value))` on a controlled input makes the typed text lag. The input needs an urgent update, and the list a deferred one.

**What they don't fix:**

- **The work isn't smaller.** The render takes as long as before, or longer because it can restart. It just stops blocking input. Rendering 50 rows with virtualization is the real fix for 5,000.
- **One slow component still blocks.** React can only pause *between* components. If a single component computes for 300 ms, move that work out or split it.
- **Work outside rendering,** such as an expensive event handler.
- **They aren't debounce.** They don't reduce network requests. Debounce waits a fixed time even on a fast machine. A deferred value adapts: on a fast device there is hardly any delay.

**My order for this problem:** profile first, then remove needless re-renders, then virtualize, then defer what is still slow.
