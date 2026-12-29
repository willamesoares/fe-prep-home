---
title: "What do container queries solve that media queries can't?"
tags: [css]
difficulty: medium
---

# Question

A card component should show its image beside the text when there's room and above it when there isn't. It appears in a wide main column and in a narrow sidebar. Why don't media queries work, and what are the limits of container queries?

# Answer

A media query asks about the **viewport**. On a 1400px screen it gives the same answer for the card in the main column and the one in the 300px sidebar. The card needs to know how much space **its own container** has.

```css
.card-slot {
  container: card / inline-size;
}

.card {
  display: grid;
  gap: 1rem;
}

@container card (width > 30rem) {
  .card {
    grid-template-columns: 12rem 1fr;
  }
}
```

`container` is shorthand for `container-name` and `container-type`. Without a name, `@container` uses the nearest ancestor that can answer the query.

**An element can't query itself.** If `.card` were the container and also changed its own width in the query, the result could change the condition, in a loop. So the container has to be an ancestor, which often means one extra wrapper.

**What `container-type: inline-size` does to the element:**

- Its width can no longer depend on its content. In a flex row, or with `width: fit-content`, it can collapse to zero, so give it a size through `flex: 1` or a grid track.
- Its height still follows the content. `container-type: size` contains both axes, so use it only when the height is set some other way.

**Container units** are relative to the container: `cqi` is 1% of its inline size.

```css
.card h2 {
  font-size: clamp(1.125rem, 0.9rem + 1.5cqi, 1.75rem);
}
```

Keep a `rem` part in there, so that the text still grows when the user zooms.

**Style queries** ask about a custom property instead of the size:

```css
@container style(--variant: compact) {
  .card { padding: 0.5rem; }
}
```

Every element is a style container by default. Size queries have worked in all major browsers since February 2023. Style queries for custom properties only since May 2026, so provide a fallback.

**When to use which:** media queries for page layout and for user preferences such as `prefers-reduced-motion`. Container queries for components that are reused in different places. Before either, check whether plain grid is enough: `grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr))` adapts with no query at all.
