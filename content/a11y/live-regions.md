---
title: "How do ARIA live regions work, and why do they sometimes stay silent?"
tags: [a11y, html]
difficulty: medium
---

# Question

A form shows a "Saved" message after submitting. Sighted users see it, but the screen reader says nothing. How do you fix it, and what usually goes wrong?

# Answer

Screen readers read what the user moves to. A change elsewhere on the page is silent unless it happens in a **live region**, an element whose text changes are announced without moving focus.

```html
<div role="status" id="message"></div>
```

```js
document.getElementById('message').textContent = 'Saved';
```

| Markup | Behaviour | Use for |
|---|---|---|
| `role="status"` (same as `aria-live="polite"`) | Waits until the user pauses | Saved, 5 results, item added |
| `role="alert"` (same as `aria-live="assertive"`) | Interrupts | Errors and warnings that need action now |

**Why it stays silent:**

1. **The region was added together with its text.** This is the most frequent cause. Many screen readers watch regions that already exist, so `{saved && <div role="status">Saved</div>}` is unreliable. Render the empty container from the start and change only its content:

```jsx
<div role="status">{saved ? 'Saved' : ''}</div>
```

   `role="alert"` is more often announced on insertion, but an existing container is still safer.

2. **The text didn't change.** Setting "Saved" when it already says "Saved" is no change. Clear it first, then set it a moment later.
3. **The region is hidden** with `display: none`, `visibility: hidden` or `aria-hidden`. To hide it visually, use a visually-hidden class that clips it.
4. **Something else spoke over it.** If focus moves at the same moment, the announcement of the newly focused element often wins.

**Use them sparingly:**

- If the user needs to act on something, **move focus to it**. After a failed submit, focus the first invalid field or an error summary. The user then knows what is wrong and is already there.
- Don't make a whole region live, such as a chat log that is still loading its history or a list that re-renders. Everything that changes is read out.
- For counters and progress, announce at intervals, not on every update.
- A live region only delivers plain text. Links and buttons inside it are read as words, and the user still has to go and find them. A toast with an Undo button needs another way to reach that action.

In React apps, one shared announcer near the root with an `announce(message)` function avoids most of these problems.
