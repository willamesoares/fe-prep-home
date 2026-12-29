---
title: "What causes unnecessary React re-renders, and how do you spot them?"
tags: [react, performance]
difficulty: medium
---

# Question

A page feels sluggish on every interaction. What are the usual suspects for unnecessary re-renders, and how do you confirm before optimizing?

# Answer

**First rule: measure before changing anything.** Most "perf fixes" are noise unless you've seen the regression in the Profiler or in user-facing metrics.

Tools, in order of usefulness:

1. **React DevTools Profiler.** Record an interaction. Look for components that render but whose props/state didn't meaningfully change. Sort by "render time" and "render count."
2. **Highlight updates** (DevTools setting). Visually shows which components are rendering on each interaction. It's also an easy way to confirm a fix.
3. **`why-did-you-render`** library. It logs why a component re-rendered and what changed. Annoying in dev but accurate.

**The actual causes, ranked by how common they are:**

1. **State lives too high.** Setting state at the root re-renders the whole tree. Move state down to the smallest component that needs it.

2. **Context value is a new object every render.** Classic. Memoize the value or split contexts. See [Why does Context cause performance problems, and how do you fix them?](/q/react/context-perf/).

3. **Inline object/array/function props that change identity.**
   ```jsx
   <Child config={{ x: 1 }} onClick={() => doThing()} />
   ```
   Every parent render makes new `config` and `onClick` references. If `Child` is wrapped in `React.memo`, the memo doesn't help, because the props are different references. Fix with `useMemo` / `useCallback`, but only where the Profiler shows it matters. See [When does React.memo help, and when does it just add overhead?](/q/react/memo-when/).

4. **Lists without stable keys.** With index keys, reordering gives every row a different item's props, so even memoized rows re-render. See [Why does React need a stable `key` on list items?](/q/react/key-prop/).

5. **Hook state at the wrong level.** A `useState` in a parent that fires on every keystroke re-renders the whole subtree. Move the input + its state into its own component.

6. **Subscribing to too much in a store.** A Zustand/Redux selector that returns the whole store object re-renders on any change. Select narrowly:
   ```ts
   const count = useStore((s) => s.count);  // good
   const state = useStore();                 // bad
   ```

**Patterns that prevent the problem:**

- **Co-locate state.** Keep state in the leaf that owns it. Lift only when truly shared.
- **Use the children pattern to stop renders from cascading:**
  ```jsx
  function Counter({ children }) {
    const [count, setCount] = useState(0);
    return (
      <>
        <button onClick={() => setCount(c => c + 1)}>{count}</button>
        {children}
      </>
    );
  }

  function Page() {
    return (
      <Counter>
        <ExpensiveTree />
      </Counter>
    );
  }
  ```
  `Page` creates the `<ExpensiveTree />` element, and `Page` doesn't re-render when the count changes. `Counter` gets the same `children` reference back, so React skips that subtree.

- **Split contexts** along read/write or "changes often / rarely" boundaries.
- **Pull URL state out of React.** Filters, pagination, search query → in `useSearchParams`, not state.

**Things that look like fixes but aren't:**

- Wrapping every component in `React.memo`. Often a no-op or net negative. See [When does React.memo help, and when does it just add overhead?](/q/react/memo-when/).
- Wrapping every callback in `useCallback`. Same issue, plus you've added work to compute the memo.
- Turning on React Compiler before fixing structural problems. It memoizes for you, but it won't move state that lives too high.

Most "sluggish page" complaints come from doing too much work *per* render (heavy computation in the body, large lists rendered without virtualization). If the render itself is slow, fix that before you count renders.
