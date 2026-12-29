---
title: "CSR, SSR, SSG, ISR, streaming: how do you choose a rendering strategy?"
tags: [architecture, performance]
difficulty: medium
---

# Question

You're building a shop with marketing pages, 200,000 product pages, a cart, and an account area. Which rendering strategy would you use for each, and why?

# Answer

The strategies differ in **when** the HTML is made and **who** can share it:

| Strategy | HTML made | Good | Cost |
|---|---|---|---|
| **SSG** | At build | Fast from a CDN, cheap | Changes need a rebuild, and builds grow with the page count |
| **ISR** | On first request or after expiry, then cached | Static speed for many pages | Some visitors see old content |
| **SSR** | For each request | Fresh and personal | Server cost, and slower first byte |
| **Streaming SSR** | In parts during the request | The page shell arrives early | More complex errors and caching |
| **CSR** | In the browser | Simple hosting, rich interaction | Blank until JavaScript loads and data arrives |

**Two questions decide most cases:** is the page the same for everyone, and how old may it be?

**For the shop:**

- **Marketing pages: SSG.** The same for everyone and rarely changed. Rebuild when the CMS publishes.
- **Product pages: ISR.** Building 200,000 pages on each deploy is slow, and most are rarely visited. Generate the popular ones at build time and the rest on first request, and invalidate a page when its product changes.
- **Price and stock** can't be old at checkout. Keep the cached page and load those two values separately, by streaming or from the client. The server checks them again when the order is placed.
- **Cart: CSR,** or a small server-rendered part. It's personal, interactive, and of no interest to search engines.
- **Account: SSR or CSR,** behind a login, never in a shared cache. SSR gives a faster first view. CSR is simpler if the area is already an app.

**Mixing within one page** is now common. **Partial prerendering** sends a static shell from the cache and streams the dynamic parts into it. In Next.js it's what you get with `cacheComponents`. **Islands,** as in Astro, keep a page static and hydrate only the interactive components.

**Problems to mention:**

- **SSR doesn't make a page interactive.** Buttons do nothing until JavaScript has loaded and hydrated. A page can look ready and ignore clicks.
- **Caching personal HTML by accident** is a data leak. Send `Cache-Control: private` or `no-store` on anything that depends on a session.
- **Streaming fixes the status code early.** Once the first bytes are sent, a later failure can't turn into a 404 or 500. Do the checks that decide the status before you start.
- **SEO.** Google renders JavaScript, but with delay, and many other crawlers and link previews don't. Content that has to be found should be in the HTML.

Start with the most static option that meets the freshness need. It's the cheapest to run and has the fewest ways to fail.
