---
title: "Why does React need a stable `key` on list items?"
tags: [react]
difficulty: easy
---

# Question

Why does React warn when you render a list without a `key`, and what goes wrong if you use the array index?

# Answer

React uses `key` to match the **same logical item** across renders. Without a stable key, React falls back to matching by position. Insert an item at the top and React thinks every row changed: the old first row gets the new item's props, the second row gets the old first item's props, and so on. The components stay mounted, so each row keeps the state that belonged to a different item.

Using the index as a key has the same effect for any operation that changes order (insert, delete, sort):

```jsx
// Bad: index changes when you delete item #0
items.map((it, i) => <Row key={i} item={it} />)

// Good: key follows the item itself
items.map((it) => <Row key={it.id} item={it} />)
```

The visible bugs caused by bad keys:

- Component state (e.g. an `<input>`'s value) sticks to the wrong row
- Enter and exit animations play on the wrong item
- Uncontrolled DOM state (focus, scroll position) stays at the old position instead of following its item
- Every row after the change updates, when React could have moved or inserted one node

`key` only needs to be unique **among siblings**, not globally.
