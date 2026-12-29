---
title: "Which state belongs in the URL?"
tags: [state-management, architecture]
difficulty: medium
---

# Question

A product list has filters, sorting, pagination and a selected item. A user complains that refreshing loses everything. How do you decide what goes in the URL, and what are the pitfalls?

# Answer

Ask: **if someone opens this link in a new tab, or sends it to a colleague, should they see the same thing?** If so, it belongs in the URL.

| State | Where |
|---|---|
| Filters, sort, page, search text, active tab | URL |
| Item being viewed | URL, as a path (`/products/42`) |
| Whether a dropdown is open, hover | Component state |
| Text half-typed in a form | Component state, perhaps saved as a draft |
| Theme, table density | A saved preference. It's the user's, not the link's. |
| Tokens, personal data | Never. URLs end up in history, logs and `Referer` headers. |

You get refresh, sharing, bookmarks and Back for free, and the server can render the right page on the first request.

**Make the URL the only copy.** The common mistake is to read it into `useState` and synchronize both with effects. They drift apart, usually when the user presses Back. Derive the values on each render:

```jsx
const SORTS = ['newest', 'price', 'rating'];

function parseFilters(params) {
  const page = Number(params.get('page'));
  const sort = params.get('sort');
  return {
    q: params.get('q') ?? '',
    sort: SORTS.includes(sort) ? sort : 'newest',
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

function ProductList() {
  const [params, setParams] = useSearchParams();
  const filters = parseFilters(params);

  function setSort(sort) {
    const next = new URLSearchParams(params);
    next.set('sort', sort);
    next.delete('page'); // a new order makes the old page number meaningless
    setParams(next);
  }
  // …
}
```

**Pitfalls:**

- **It's user input.** Anyone can type `?page=-1&sort=banana`. Parse with defaults, as above, and never crash on a bad value.
- **History entries.** Pushing one per keystroke means pressing Back ten times to leave. Use `replace` while typing, and `push` for a deliberate step such as changing the page.
- **Typing lag.** Keep the text input in local state, and write it to the URL after a debounce. When the URL changes from outside, update the input too.
- **Everything is a string.** `?inStock=false` gives `'false'`, which is truthy.
- **Default values.** Leave them out, so that URLs stay short and one view has one address. That matters for caching and for search engines.
- **Length.** Browsers accept long URLs, but servers and proxies often stop at about 8 KB. For very large state, save it on the server and put an id in the URL.
- **Old links.** People bookmark them, so a renamed parameter needs a redirect or a fallback.

Libraries such as nuqs or TanStack Router add typed, validated search parameters, so you don't have to write the parsing yourself.
