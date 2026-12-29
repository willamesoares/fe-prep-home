---
title: "Implement an LRU cache"
tags: [algorithm, js]
difficulty: medium
---

# Question

Design a cache with a fixed capacity. When it's full, adding an entry removes the **least recently used** one. `get` and `set` must both run in O(1).

# Answer

You need two things: finding a key quickly, and knowing which key was used longest ago. A JavaScript `Map` does both, because it remembers **insertion order**. Deleting a key and adding it again moves it to the end.

```js
class LRUCache {
  #map = new Map();

  constructor(capacity) {
    if (!Number.isInteger(capacity) || capacity < 1) {
      throw new RangeError('capacity must be a positive integer');
    }
    this.capacity = capacity;
  }

  get(key) {
    if (!this.#map.has(key)) return undefined;
    const value = this.#map.get(key);
    this.#map.delete(key);
    this.#map.set(key, value); // now the most recent
    return value;
  }

  set(key, value) {
    this.#map.delete(key);
    this.#map.set(key, value);
    if (this.#map.size > this.capacity) {
      const oldest = this.#map.keys().next().value;
      this.#map.delete(oldest);
    }
  }
}
```

```js
const cache = new LRUCache(2);
cache.set('a', 1);
cache.set('b', 2);
cache.get('a');      // 'a' is now the most recent
cache.set('c', 3);   // removes 'b'
cache.get('b');      // undefined
```

**Easy mistakes:**

- Forgetting that `get` counts as use. Without the re-insert you have built a first-in, first-out cache.
- Testing `if (!value)`, which treats a cached `0`, `''` or `null` as missing. Use `has`.
- Calling `set` on an existing key without deleting it first. `Map` then keeps the old position.
- Finding the oldest key with `[...map.keys()][0]`, which copies all the keys and is O(n).

**If you may not rely on `Map` order,** combine a hash map with a **doubly linked list**. The map gives you the node in O(1). The list keeps the order, and with both `prev` and `next` you can take a node out of the middle in O(1). A singly linked list can't do that, because you'd have to search for the previous node. Use dummy head and tail nodes to avoid special cases for an empty list.

**Where it's useful in frontend code:** search results by query, decoded images, measured row heights, compiled templates. Any module-level `Map` used as a cache in an SPA needs a limit, or it is a memory leak.

**Extensions:**

- **Expiry:** store `{ value, expiresAt }` and treat an expired entry as missing in `get`. Size limits and freshness are separate concerns, and most caches need both.
- **Limit by size:** count bytes instead of entries, and remove old ones in a loop until the new one fits.
- **Async values:** cache the *promise*, so that two callers asking at once share one request. Delete it if it rejects, or you will have cached the error.
