---
title: "When and how would you virtualize a long list?"
tags: [react, performance]
difficulty: hard
---

# Question

A table renders 5,000 rows and the page locks up for a second on every render. Walk through how list virtualization solves it, when it's the right call, and what breaks.

# Answer

**The core idea:** the DOM only holds what's visible. As the user scrolls, you reuse a small pool of row nodes and update their content and position. Whether you have 5,000 rows or 5,000,000, the DOM size stays roughly constant.

**Why naive lists die:**

- React reconciles 5,000 nodes every render. Even a fast diff on each one adds up.
- The browser computes layout, paint, and composite for everything mounted.
- Initial commit time becomes seconds, not milliseconds.

**When virtualization is the answer:**

- More than ~200 rows AND rows are non-trivial (multiple cells, images, computed values).
- The user scrolls through them — pagination doesn't fit the UX.
- You measure a slow render in the Profiler tied to row count.

**When it's the wrong answer:**

- The list is short (< 100 items). The library's overhead exceeds the savings.
- You want full-page `Cmd+F` to find text — virtualized rows that aren't rendered aren't searchable. Browsers can't find what isn't in the DOM.
- SEO matters — search engines see only the rendered subset.

**Libraries that do this correctly:**

- **TanStack Virtual** — headless, supports dynamic row heights, vertical or horizontal. The current best default.
- **react-window** — smaller API surface, fast, but requires fixed-size rows (or estimated + measured).
- **react-virtuoso** — opinionated, includes group-headers, sticky-headers, scroll-to-index out of the box.

**Sketch with TanStack Virtual:**

```jsx
function VirtualList({ rows }) {
  const parentRef = useRef(null);
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 40,
    overscan: 5,
  });

  return (
    <div ref={parentRef} style={{ height: 600, overflow: 'auto' }}>
      <div style={{ height: virtualizer.getTotalSize(), position: 'relative' }}>
        {virtualizer.getVirtualItems().map((v) => (
          <div
            key={v.key}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              transform: `translateY(${v.start}px)`,
            }}
          >
            <Row data={rows[v.index]} />
          </div>
        ))}
      </div>
    </div>
  );
}
```

**The things that always trip people up:**

1. **Variable row heights.** Use `measureElement` or `estimateSize` + measurement. Wrong heights cause scroll jumps.
2. **Sticky elements inside rows.** `position: sticky` doesn't work cleanly inside `transform`-positioned rows. Workarounds exist; design around it if possible.
3. **Focus management.** A focused element scrolled out of view unmounts. Tab order resets. Pre-render the focused row's neighbors via `scrollToIndex`, or design so the data doesn't depend on focus persistence.
4. **Animations.** Mounting/unmounting on scroll fights with FLIP animations. Disable transitions on virtualized children.
5. **Mobile momentum scrolling.** Some libraries lose rows during fast inertial scroll on iOS. Test on a real device.

**The alternative ladder, before reaching for virtualization:**

1. Can you paginate or "load more"? Usually yes, and it's simpler.
2. Can you lazy-load images and defer formatting? That alone fixes many "slow list" complaints.
3. Are the rows really the cost, or is each row doing too much work? See [[rerender-causes]].

Virtualize when you've exhausted those — not as a first instinct.
