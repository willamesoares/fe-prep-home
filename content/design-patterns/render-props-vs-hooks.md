---
title: "Render props vs custom hooks — is there a reason to still use render props?"
tags: [design-patterns, react]
difficulty: medium
---

# Question

Hooks replaced most of what render props were used for. Are there cases where render props are still the right tool?

# Answer

Render props (or function-as-children) and custom hooks both share **logic**. The difference is what they let you share.

| Sharing… | Hook | Render prop |
|---|---|---|
| Stateful logic (subscriptions, timers, fetches) | ✅ | ✅ |
| JSX structure / layout | ❌ | ✅ |
| Imperative control over rendering | ❌ | ✅ |

A hook returns *values*. A render prop returns *markup* the component author controls but the consumer customizes inside.

**Where hooks win:**

```jsx
function Counter() {
  const { count, increment } = useCounter();
  return <button onClick={increment}>{count}</button>;
}
```

Clean, composable, no extra component in the tree. 95% of "share this logic" cases.

**Where render props still earn their keep:**

1. **You need to inject markup, not just values.** A `<VirtualList>` needs to render the items itself (it controls scroll, windowing, measurement) but the consumer decides what each row looks like:

   ```jsx
   <VirtualList items={rows} estimateSize={() => 40}>
     {(row) => <RowView data={row} />}
   </VirtualList>
   ```

   A hook can't do this — the rendering is owned by the library.

2. **Headless component libraries.** Downshift, React Table, React Hook Form's `Controller` — they expose render props because they need to wrap your render in their own behavior (refs, accessibility, focus management). A hook returns props you'd have to spread yourself; render props apply them for you.

3. **You want a hard contract on what gets rendered.** Render props let the library guarantee "exactly one element with these ARIA attributes." A hook can't enforce that — the consumer might forget to spread the props.

4. **Conditional access to a resource.** A `<RequireAuth>{(user) => …}</RequireAuth>` makes "you can only render this with a user" enforceable at the type level.

**Anti-pattern: render props for things hooks handle.**

```jsx
// Don't:
<MousePosition>{({ x, y }) => <div>{x},{y}</div>}</MousePosition>

// Do:
const { x, y } = useMousePosition();
```

Wrapping logic in JSX where a function call would do is just nesting for its own sake.

**The honest verdict:** prefer hooks. Reach for render props when the library, not the consumer, owns the render tree.
