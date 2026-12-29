---
title: "Design a collaborative text editor. OT or CRDT?"
tags: [system-design, architecture]
difficulty: hard
---

# Question

Two people edit the same paragraph at the same time, and one of them is on a train with a bad connection. How do you make both end up with the same text? Compare the main approaches.

# Answer

**The problem.** The text is `cat`. Ana inserts `s` at position 3 while Ben deletes position 0. If each edit is applied as sent, Ana's insert lands at position 3 of `at`, which doesn't exist. Both must see their own typing immediately, and both must end with `ats`.

**Last write wins** on the whole document is the simplest approach and loses someone's work. It is fine per field in a form, and wrong for shared text.

**Operational transformation (OT)** sends operations and adjusts them against operations that happened at the same time. Ana's `insert(3, 's')` becomes `insert(2, 's')` once Ben's delete is known.

- A central server puts operations in order, which keeps the transform rules manageable.
- Documents stay compact.
- Transform functions are hard to get right as you add operation types, and long offline edits mean transforming against a long history.
- Google Docs is the best-known example.

**CRDTs** give every character a permanent unique id. An insert says "after the character with this id", so its meaning doesn't depend on positions.

- Operations can arrive in any order, and replicas that have seen the same set end up identical.
- Offline work and peer-to-peer sync come naturally.
- Deleted characters usually leave markers behind, so documents carry extra metadata.
- Libraries such as Yjs and Automerge do the hard part.

**My choice for a new product:** a CRDT library, usually Yjs, because it has bindings for common editors and handles offline. I would choose OT if the team already ran an OT server.

**The rest of the design:**

- **Editor model:** use a framework with a structured document, such as ProseMirror, Lexical or CodeMirror. Raw `contenteditable` behaves differently across browsers.
- **Transport:** WebSocket for updates. The server stores the update log and compacts it into snapshots, so that opening a document doesn't replay years of edits.
- **Local storage:** save to IndexedDB, so a reload on the train loses nothing.
- **Presence:** cursors and names go over a separate channel that isn't saved. Anchor cursors to character ids, so they move with the text.
- **Undo:** it must undo my last change, not the last change anyone made. That needs per-user history.
- **Permissions:** the server has to check each update, because a client can be modified. Removing someone's access must also close their connection.

**A limit worth naming:** both approaches guarantee that everyone sees the *same* text, not that it makes sense. If two people rewrite the same sentence, the merge can contain both versions mixed together. Presence helps here, because people avoid a sentence when they see a cursor in it. Version history covers the rest.
