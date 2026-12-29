---
title: "Design an infinite-scrolling news feed"
tags: [system-design, performance, state-management]
difficulty: hard
---

# Question

Design the frontend of a social feed: posts with text, images and video, likes, and new posts arriving while the user reads. How do you paginate, store the data, and keep scrolling smooth after hundreds of posts?

# Answer

**Pagination: use cursors.** With offsets (`?page=3`), a new post at the top shifts everything and page 3 repeats an item from page 2. A cursor says "after this item" and doesn't move:

```json
{
  "items": [{ "id": "p91", "authorId": "u7", "likeCount": 12 }],
  "nextCursor": "eyJpZCI6InA5MSJ9"
}
```

The trade-off is that you can't jump to page 40, which nobody needs in a feed.

**Store the data normalized.** Keep posts and users by id, and the feed as a list of ids:

```ts
interface FeedStore {
  posts: Record<string, Post>;
  users: Record<string, User>;
  feed: { ids: string[]; nextCursor: string | null };
}
```

A like then updates one object, and the feed, the detail page and a profile page all show it. Remove duplicate ids when adding a page, because ranked feeds can still repeat items.

**Loading more:** put a sentinel element after the last post and watch it with `IntersectionObserver`, using a `rootMargin` of about a screen so that the next page is requested early. Guard against a second request while one is running. On an error, show a retry button and don't retry on every scroll.

**Keeping it smooth:**

- **Virtualize** once the list gets long, so that only the rows near the viewport are in the DOM. Heights vary, so measure rows after render and cache the result.
- `content-visibility: auto` with `contain-intrinsic-size` is a cheaper first step. It skips layout and paint for off-screen posts but keeps their DOM nodes.
- Send image dimensions in the API response and set `width` and `height`, so that nothing jumps when images load.
- Lazy-load images, and play only the video in view.

**New posts while reading:** don't insert them above the reader. Collect them and show a "5 new posts" button that adds them and scrolls up. Polling every 30 to 60 seconds is usually enough.

**Likes:** update optimistically, send the request, and roll back on failure. Make the endpoint set a state (`PUT /posts/1/like`) and not toggle it, so that a retry is harmless.

**Coming back:** when the user opens a post and presses Back, they expect the same position. Keep the feed data and the scroll offset in memory, or keep the feed mounted.

**Accessibility:** infinite scroll makes the page footer unreachable, so move those links elsewhere. ARIA has a `feed` role, with `article` children that carry `aria-posinset` and `aria-setsize`. A "Load more" button is a simpler alternative that works for everyone.

**First load:** render the first few posts on the server, load the rest on the client, and preload the first image if it is the LCP element.
