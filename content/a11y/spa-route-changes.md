---
title: "What breaks for screen reader users when an SPA changes route?"
tags: [a11y, architecture]
difficulty: medium
---

# Question

With a full page load, the browser handles a lot for assistive technology. What do you lose with client-side routing, and what do you add back?

# Answer

On a full load the browser resets focus to the top of the document, the screen reader announces the new page title, and the scroll position goes to the top. With client-side routing, JavaScript swaps part of the DOM and none of that happens. A screen reader user activates a link and hears nothing. Focus stays on a link that may no longer exist, in which case it falls back to `<body>`.

**What to add on each navigation:**

1. **Update `document.title`,** with the specific part first: "Billing | Acme".
2. **Move focus to the new content.** The usual target is the page's `<h1>`:

```jsx
function PageHeading({ children }) {
  const ref = useRef(null);

  useEffect(() => {
    ref.current?.focus();
  }, []);

  return <h1 ref={ref} tabIndex={-1}>{children}</h1>;
}
```

   `tabindex="-1"` makes it focusable by script without adding a tab stop. Focusing the heading also gets it announced, so the user knows where they are.

3. **Handle scroll.** Go to the top on a new navigation and restore the old position on Back.

**Details:**

- **Skip the first load.** The browser already did its job, and moving focus then makes screen readers skip the header. The component above needs a check for that, for example a module-level flag set after the first navigation.
- **Wait for the content.** If the route suspends, focus the heading when it appears. Focusing a skeleton announces nothing useful.
- **Don't treat every URL change as a page.** When a filter updates the query string, moving focus takes the user away from the filter. Announce the new result count in a live region instead.
- **Keep links as links.** Use a real `<a href>` through the router's link component. A `div` with `onClick` loses keyboard access, "open in new tab", and the link role.

**What your framework does:** Next.js includes a route announcer that reads out the new page's title. Other routers do less. Check the behaviour of yours with a screen reader before adding your own, because two announcements are also a problem.

**A different answer to mention:** for content sites, ordinary page loads give you all of this for free. Cross-document view transitions can add the smooth change that often motivates an SPA.
