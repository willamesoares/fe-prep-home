---
title: "Design a notes app that works offline"
tags: [system-design, architecture]
difficulty: hard
---

# Question

Users should be able to open the app, read, and edit notes with no connection, then sync when they're back online. Which browser features do you use, and how do you handle conflicts?

# Answer

The main decision is that the **UI reads and writes a local database**, and syncing happens in the background. The network is then never in the path of a keystroke.

**1. Loading the app offline: a service worker.** Precache the app shell (HTML, JS, CSS) with hashed file names. Serve the shell from the cache and check for a new version in the background.

Updates need care. A new service worker waits until all tabs using the old one are closed. Show a "new version available" prompt and don't call `skipWaiting()` silently, since that can leave an old page asking for chunks that no longer exist.

**2. Storing data: IndexedDB.** `localStorage` is synchronous, limited to about 5 MB and holds only strings. Browsers may delete stored data when space is low, so call `navigator.storage.persist()`. Safari also removes script-written storage after 7 days of browser use without interaction with the site, unless the app is on the home screen. Unsynced work shouldn't stay unsynced for long, and the UI should show that it exists.

**3. Recording changes: an outbox.** Every edit writes the note and a queue entry in the **same transaction**:

```ts
interface OutboxEntry {
  id: string;            // idempotency key, generated on the client
  noteId: string;
  baseVersion: number;   // the server version this edit started from
  patch: Partial<Note>;
  createdAt: number;
}
```

Generate note ids on the client (`crypto.randomUUID()`), so that a new note can be edited and linked before the server has seen it.

**4. Syncing.** Push the outbox in order, then pull everything changed since the last sync cursor. The server ignores an entry id it has already processed, so retrying after a timeout is safe. Deletes must be stored as tombstones, or a device that was offline will bring the note back.

Trigger a sync on app start, on the `online` event, when the tab becomes visible, and on a timer. `navigator.onLine` only says there is a network interface, so the real test is whether the request succeeds. Background Sync exists only in Chromium browsers, so treat it as a bonus. With several tabs open, use the Web Locks API so that only one syncs.

**5. Conflicts.** The server compares `baseVersion` with its current version. If they differ:

- **Different fields changed:** merge them.
- **The same short field, such as the title:** last write wins is acceptable.
- **The same body text:** keep both, as a merged text through a CRDT or as a "conflicted copy" that the user resolves. Don't drop an edit silently.

**What the user sees:** a small status per note (saved on this device, synced, failed). An error on one note must not block the others.

**Also plan for:** migrating the local schema, since users can return after months with an old one; logging out, which should warn about unsynced notes and then clear the data; and clocks, which are wrong on some devices, so order by server version and not by client time.
