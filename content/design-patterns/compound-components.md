---
title: "Explain the compound component pattern in React"
tags: [design-patterns, react]
difficulty: medium
---

# Question

What is the compound component pattern, what problem does it solve, and what's the implementation cost compared to a single props-driven component?

# Answer

A compound component is a parent that exposes children as a public API:

```jsx
<Tabs defaultValue="overview">
  <Tabs.List>
    <Tabs.Trigger value="overview">Overview</Tabs.Trigger>
    <Tabs.Trigger value="details">Details</Tabs.Trigger>
  </Tabs.List>
  <Tabs.Panel value="overview">…</Tabs.Panel>
  <Tabs.Panel value="details">…</Tabs.Panel>
</Tabs>
```

The parent owns the state; the children read it via context. The consumer composes the markup directly, choosing what to render and where.

**What it solves:**

- **Prop explosion.** A prop-driven `<Tabs items={[...]} renderTab={...} renderPanel={...} />` quickly grows 12 props none of which compose well.
- **Layout flexibility.** Consumers can put a sidebar between the list and the panel, wrap a trigger in a tooltip, or drop a panel anywhere, with no API additions.
- **Discoverability.** `<Tabs.` autocompletes to a small, documented surface. Better than reading the props table.

**Implementation sketch:**

```jsx
const TabsContext = createContext(null);

function Tabs({ defaultValue, children }) {
  const [value, setValue] = useState(defaultValue);
  return (
    <TabsContext.Provider value={{ value, setValue }}>
      {children}
    </TabsContext.Provider>
  );
}

Tabs.Trigger = function Trigger({ value: own, children }) {
  const { value, setValue } = useContext(TabsContext);
  return (
    <button data-active={value === own} onClick={() => setValue(own)}>
      {children}
    </button>
  );
};

Tabs.Panel = function Panel({ value: own, children }) {
  const { value } = useContext(TabsContext);
  return value === own ? <div>{children}</div> : null;
};
```

**The costs you should name:**

- **Implicit coupling.** `Tabs.Trigger` outside of `Tabs` either crashes or silently does nothing. Throw a clear error in the context check.
- **Cloning children with `React.Children.map` is a smell.** Use context instead, because children-cloning breaks down with fragments, conditional renders, and wrapper components.
- **Harder to type.** TypeScript generics on the value type need careful threading through context. Worth it for shared UI primitives; overkill for a one-off.

When to reach for it:

- You're building a primitive that lives in your design system (Tabs, Accordion, Menu, Dialog, Listbox).
- Multiple teams will consume it and need flexibility you can't predict.

When NOT to:

- A one-off component used in three places. A flat props API is shorter and clearer.
- The "children" are really a list of data. Use an `items={[...]}` prop.

Radix UI, Reach UI, and Headless UI all use this pattern. Reading their source is the fastest way to internalize the trade-offs.
