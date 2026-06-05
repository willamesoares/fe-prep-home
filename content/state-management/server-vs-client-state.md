---
title: "Why separate server state from client state? (React Query / SWR)"
tags: [state-management, react, performance]
difficulty: medium
---

# Question

You started a project with Redux and put fetched data in it. Now you have caching bugs, stale data, duplicate requests, and complicated loading states. What did React Query/SWR change about this?

# Answer

Server state is fundamentally different from client state:

| | Client state | Server state |
|---|---|---|
| Owned by | The browser | A remote server |
| Synchronous | Yes | No |
| Can go stale | No | Yes, at any moment |
| Needs caching | No | Yes |
| Needs deduplication | No | Yes |

If you put server state into Redux/Zustand/Jotai, *you* have to write everything in the right column. Most teams end up with 30% of their reducer code being request lifecycle ceremony (`FETCH_X_REQUESTED`, `FETCH_X_SUCCESS`, `FETCH_X_FAILED`) and bespoke caching that has subtle bugs.

**What a server-state library gives you for free:**

- **Caching keyed by query.** Two components asking for `users/42` make one request and share the result.
- **Deduplication.** Three rapid calls collapse into one in-flight request.
- **Stale-while-revalidate.** Show cached data instantly, refetch in the background, swap when fresh.
- **Refetch on focus, on reconnect, on interval.** One config line, not 200 lines of plumbing.
- **Optimistic updates with automatic rollback** on error.
- **Loading/error states per query, not global.** No more "global isLoading flag."

```ts
const { data, isLoading, error } = useQuery({
  queryKey: ['user', id],
  queryFn: () => fetch(`/api/users/${id}`).then((r) => r.json()),
});
```

That hook call handles caching, deduplication, refetching, and lifecycle. The same logic in raw Redux is dozens of lines.

**Where it doesn't apply:**

- **WebSocket / streaming data** — not request/response shaped. Push your own store, or use a library built for that.
- **Persistent local-first state** — IndexedDB-backed offline apps benefit from libraries like Replicache or Yjs.
- **Truly client-only state** — modal open/closed, form draft, theme. Use `useState`, context, or Zustand.

**Mental flip that helps:**

Stop thinking "I'll fetch this and store it." Start thinking "I'll *declare* what data this component needs; the library decides when to fetch, when to refetch, and when to evict." It's React for data.

**Common mistake to avoid:** dumping server state into Redux *and* using React Query. Pick one source of truth per piece of data. Two caches that disagree will eventually disagree visibly to the user.
