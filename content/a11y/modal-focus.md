---
title: "What does an accessible modal dialog need to do with focus?"
tags: [a11y, html]
difficulty: medium
---

# Question

You open a modal from a button. Describe what should happen to keyboard focus from opening to closing. How much of it does the native `<dialog>` element do for you?

# Answer

1. **On open, focus moves into the dialog.** Otherwise keyboard users are still behind it, and screen reader users may not know it opened.
2. **While open, the rest of the page can't be reached,** by Tab, by click or by a screen reader's reading commands.
3. **Escape closes it,** and there is a visible close button.
4. **On close, focus returns to the element that opened it.** If that element is gone, for example because the dialog deleted its row, move focus somewhere sensible such as the list's heading.
5. **It has a name,** usually through `aria-labelledby` pointing at its heading.

**`<dialog>` with `showModal()` covers most of this:**

```html
<button id="open">Delete project</button>

<dialog id="confirm" aria-labelledby="confirm-title">
  <h2 id="confirm-title">Delete this project?</h2>
  <p>This can't be undone.</p>
  <form method="dialog">
    <button value="cancel" autofocus>Cancel</button>
    <button value="delete">Delete</button>
  </form>
</dialog>
```

```js
const dialog = document.getElementById('confirm');
document.getElementById('open').addEventListener('click', () => dialog.showModal());
dialog.addEventListener('close', () => {
  if (dialog.returnValue === 'delete') deleteProject();
});
```

You get the dialog role, an inert page behind it, Escape to close, focus moved in and returned, a `::backdrop` to style, and the **top layer**, so no `z-index` can cover it.

`dialog.show()` and the plain `open` attribute give you a non-modal dialog with none of the inert behaviour. Mixing them up is a common mistake.

**What you still decide:**

- **Where focus lands.** The default is the first focusable element. For a destructive action, focus Cancel. For a long text, focus the heading with `tabindex="-1"`, so that the reader doesn't start at the bottom.
- **Closing on an outside click** isn't on by default. The `closedby="any"` attribute adds it, but it only reached all major browsers in December 2026, so older versions need a click handler.
- **Background scroll.** The page behind can still scroll. `body:has(dialog:modal) { overflow: hidden; }` handles it.

**If you build one from a `div`,** you need `role="dialog"`, `aria-modal="true"`, a name, `inert` on everything outside it, and the focus and Escape handling by hand. Trapping Tab with a key listener isn't enough by itself, because screen reader users can move without Tab.
