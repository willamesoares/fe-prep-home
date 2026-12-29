---
title: "Design an autocomplete search box"
tags: [system-design, performance, a11y]
difficulty: hard
---

# Question

Design the frontend for a search box that suggests results as the user types, like the one on a large shop. Cover the component's API, how it requests data, caching, and what happens on a slow network.

# Answer

**Clarify first.** Are suggestions plain text or rich rows with images? Can the user submit free text or only pick a suggestion? Is it used in one place or as a shared component? How fresh must results be? I'll assume text suggestions, free text allowed, shared component.

**Structure:**

- An **input and list** component that owns the open state, the highlighted index and the keyboard handling.
- A **data layer** that turns a query into results: debounce, cache, cancel, retry.
- The parent supplies `getSuggestions(query, { signal })`, `renderItem`, and `onSelect`. The component doesn't know about URLs.

**Requesting data:**

1. **Debounce** by about 150 to 300 ms. Longer feels slow, shorter sends a request for almost every key.
2. **Set a minimum length** of maybe 2 characters, and trim and lowercase the query before using it as a key.
3. **Handle out-of-order responses.** The answer for `re` can arrive after the answer for `react`. Abort the previous request, and also ignore any response whose query isn't the current one.
4. **Cache by query** with a size limit and a short lifetime, so that backspacing is instant. If a response for `rea` was the complete list, `reac` can be filtered from it locally. If the server cut the list off at 10, it can't.

```js
async function load(query) {
  controller?.abort();
  controller = new AbortController();
  const cached = cache.get(query);
  if (cached) return show(query, cached);
  try {
    const results = await getSuggestions(query, { signal: controller.signal });
    cache.set(query, results);
    if (query === currentQuery()) show(query, results);
  } catch (error) {
    if (error.name !== 'AbortError') showError(query);
  }
}
```

**The server side,** briefly: a prefix index with popularity ranking, a cap on results, and responses that a CDN can cache for common prefixes if they aren't personalized.

**Slow or failing network:** keep the previous suggestions on screen while loading so the list doesn't flicker, show a loading hint only after a short delay, and never block submitting the text. If suggestions fail, the search box still has to work as a plain input.

**Rendering:** limit the list to around 10 rows, which removes any need for virtualization. Highlight the match by splitting the string into elements, never by building HTML from the query, since that is an XSS hole. Reserve space for images.

**Accessibility:** this is the ARIA combobox pattern. DOM focus stays in the input, `aria-activedescendant` points at the highlighted option, and a polite live region announces the number of results.

**What to measure:** time from keystroke to suggestions, how often a suggestion is picked, the share of searches with no results, and the error rate.

**Trade-off to raise:** showing recent searches on focus costs no request and helps many users, but it stores personal data on a device that may be shared. Give users a way to clear it.
