---
title: "When does React.memo actually help, and when does it just add overhead?"
tags: [react, performance]
difficulty: medium
---

# Question

`React.memo` wraps a component to skip re-renders when props haven't changed. Why isn't it the default? When is wrapping a component in `memo` a net loss?

# Answer

`React.memo` does a **shallow comparison** of props on every render. If all references are equal, it skips the render. If not, it re-renders normally.

That comparison isn't free. For a component that re-renders cheaply (small JSX, no expensive children), the prop comparison can cost as much as the render itself — sometimes more. That's why it's not the default.

**When memo helps:**

1. **The component is expensive to render**, AND
2. **It re-renders frequently because of parent renders**, AND
3. **Its props are usually reference-stable** (primitive values, or memoized objects/functions).

All three conditions matter. Skip any one and memo is at best a wash.

**Concrete example where memo helps:**

```jsx
const Row = React.memo(function Row({ item, onSelect }) {
  // expensive: renders 30 cells, formats currency, etc.
  return <tr>…</tr>;
});

function Table({ items, onSelect }) {
  return items.map((item) => (
    <Row key={item.id} item={item} onSelect={onSelect} />
  ));
}
```

If `onSelect` is wrapped in `useCallback` and `item` references are stable across renders, memo skips re-renders of rows whose data didn't change.

**Where memo silently does nothing:**

```jsx
const Child = React.memo(function Child({ config }) { … });

<Child config={{ x: 1 }} />  // new object every parent render → memo skipped
```

A new inline object means a new reference. Memo compares references and concludes "changed." The component still re-renders, and now you also pay for the comparison.

Same issue with inline functions, inline arrays, JSX as a prop (`<Child header={<Header />}>`), and spread props from a fresh object.

**A custom equality function exists but rarely earns its keep:**

```jsx
React.memo(Component, (prev, next) => prev.item.id === next.item.id);
```

You're now hand-rolling shallow comparison. If you need this, you're often better restructuring the data or splitting the component.

**Honest rules:**

- **Default: don't memo.** React is fast. Most components don't need it.
- **Profile before memoizing.** If the React DevTools Profiler doesn't show this component as a problem, don't pre-emptively wrap it.
- **If you memo, audit the props.** A memoed component with one unstable prop is just slower.
- **`useMemo` / `useCallback` have the same trap.** They cost work and only pay off when the memoized value is consumed by a memoed child (or used as a dependency).

**The future:** React Compiler (when stable) does this automatically and more accurately than humans. Until then, manual memoization is a precision tool — apply where the Profiler points, not everywhere "just in case."
