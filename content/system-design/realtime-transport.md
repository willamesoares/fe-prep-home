---
title: "Polling, server-sent events or WebSockets: how do you pick?"
tags: [system-design, architecture]
difficulty: medium
---

# Question

You're building three features: a dashboard that refreshes its numbers, a progress stream for a long export, and a chat. Which transport would you use for each, and what do you need to handle in production?

# Answer

| | Direction | Reconnects by itself | Good for |
|---|---|---|---|
| **Polling** | Client asks | Each request is new | Data that may be some seconds old |
| **Server-sent events** | Server to client | Yes | Notifications, progress, streamed text |
| **WebSocket** | Both ways | No, you write it | Chat, presence, collaboration, games |

**Dashboard: polling.** A request every 30 seconds works with your existing auth, caching and monitoring. Stop when the tab is hidden, and add some random jitter so that clients don't all hit the server at once.

**Export progress: SSE.** It's a normal HTTP response that stays open, with a small client API:

```js
const source = new EventSource('/exports/42/events');
source.addEventListener('progress', (e) => render(JSON.parse(e.data)));
source.addEventListener('done', () => source.close());
```

If the connection drops, the browser reconnects. If the server gave its events an `id`, the browser sends the last one in `Last-Event-ID`, so that the server can continue from there.

Two limits: `EventSource` can't set headers, so auth has to come from a cookie or you read the stream with `fetch`. And over HTTP/1.1 browsers allow about 6 connections per origin across all tabs, so serve it over HTTP/2 or later.

**Chat: WebSocket.** Users send as often as they receive, and typing indicators and presence need low latency. You take on more work:

- **Reconnecting** with exponential backoff and jitter. Without jitter, a server restart brings every client back in the same second.
- **Catching up.** After a reconnect, ask for messages since the last id you saw. The socket doesn't replay what you missed.
- **Heartbeats.** A dead connection can look open for minutes. Send a ping on a timer and reconnect if no answer comes.
- **Duplicates and order.** Give each message a client-generated id, so a retry can be recognized.
- **Auth.** The browser API can't set headers on the handshake. Use a cookie and check `Origin` on the server, because CORS doesn't apply to WebSockets. A short-lived ticket in the URL or the first message also works.
- **Scaling.** Connections are long-lived and tied to one server, so you need a pub/sub layer behind them and a plan for draining them on deploy.

**WebTransport**, over HTTP/3, adds multiple streams and unreliable delivery. It has been in all major browsers since March 2026 and suits games and media. For chat it's rarely worth the extra server work yet.

Start with the simplest one that meets the latency need. Moving from polling to SSE later is a small change if the UI reads from a store and doesn't know where updates come from.
