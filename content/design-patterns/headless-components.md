---
title: "What is a headless component, and when is it a better choice than a styled one?"
tags: [design-patterns, react, a11y]
difficulty: medium
---

# Question

Three products in your company need the same select component with very different looks. The current one has 40 props for styling. How would a headless design help, and what does it cost?

# Answer

A **headless component** supplies behaviour, state and accessibility, and leaves the markup and styles to you. The 40 props exist because one component decides both *how it works* and *how it looks*, and the three products only agree on the first.

**As a hook,** it returns state and functions that produce props:

```jsx
function useDisclosure() {
  const [isOpen, setIsOpen] = useState(false);
  const id = useId();

  return {
    isOpen,
    getButtonProps: ({ onClick, ...props } = {}) => ({
      ...props,
      type: 'button',
      'aria-expanded': isOpen,
      'aria-controls': id,
      onClick: (event) => {
        onClick?.(event);
        if (!event.defaultPrevented) setIsOpen((open) => !open);
      },
    }),
    getPanelProps: (props = {}) => ({ ...props, id, hidden: !isOpen }),
  };
}
```

```jsx
function Faq({ question, answer }) {
  const { isOpen, getButtonProps, getPanelProps } = useDisclosure();
  return (
    <section>
      <h3>
        <button {...getButtonProps({ className: 'faq-button' })}>
          {question} <Chevron up={isOpen} />
        </button>
      </h3>
      <div {...getPanelProps()}>{answer}</div>
    </section>
  );
}
```

These **prop getters** matter more than they look. The caller can add their own `onClick` and the getter combines both. If the hook returned a plain object, `<button {...buttonProps} onClick={track}>` would replace the hook's handler without warning.

**As unstyled components,** the same idea uses compound parts (`Select.Root`, `Select.Trigger`, `Select.Item`) that render minimal elements and accept `className`. They're easier to use and harder to get wrong, because each part puts its own ARIA attributes in place. Radix, React Aria, Base UI and Ark UI offer this. Downshift and TanStack Table are the hook style.

**What it costs:**

- **More code for each use.** Someone has to write markup and styles each time.
- **Consumers can break accessibility,** by leaving out a part or putting `getButtonProps` on a `div`.
- **Styling states** needs hooks such as `data-state="open"` or `aria-expanded` selectors, which become part of your public API.

**What I'd do here:** three layers. A headless library handles keyboard, focus and ARIA. Each product has a thin styled `Select` on top of it. Feature code uses only the styled one, so nobody assembles parts in a page.

**When a styled component is enough:** one product with one look. Splitting it then adds an API nobody needs.

**Build or use a library?** For a disclosure like the one above, write it. For select, combobox, menu or date picker, use a library. Typeahead, touch screen readers, right-to-left text and collision handling take a long time to get right.
