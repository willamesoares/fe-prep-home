---
title: "What are React Server Components, and how are they different from SSR?"
tags: [react, architecture]
difficulty: hard
---

# Question

Explain what runs where with Server Components. What does `'use client'` actually mark, and what can you pass from a Server Component to a Client Component?

# Answer

**SSR** takes components that also run in the browser and renders them to HTML first. Their JavaScript is still downloaded and hydrated, so SSR improves how soon content appears and not how much code you ship.

**Server Components** run only on the server or at build time. Their code never reaches the browser. They can be `async` and read a database directly:

```jsx
// Server Component: no directive needed
export default async function ProductPage({ id }) {
  const product = await db.product.find(id);
  return (
    <article>
      <h1>{product.name}</h1>
      <Markdown source={product.description} />
      <AddToCart productId={product.id} />
    </article>
  );
}
```

```jsx
// AddToCart.jsx
'use client';

export function AddToCart({ productId }) {
  const [quantity, setQuantity] = useState(1);
  // …
}
```

The markdown library stays on the server. Only `AddToCart` and what it imports is sent.

The two work together. Server Components produce a serialized description of the UI, Client Components are filled in, and SSR turns the result into HTML for the first load. On later navigations the browser receives a new description and React merges it, keeping client state.

**`'use client'` marks a boundary in the module graph.** The file and everything it imports become client code. Three consequences:

- You don't need it in every client file, only where server code imports client code.
- Client Components are still rendered on the server for the initial HTML. The name means "also runs on the client".
- Put it as low in the tree as you can. On a layout, it pulls the whole page into the bundle.

**Client Components can't import Server Components, but can receive them as `children`:**

```jsx
<Tabs>            {/* client: owns the state */}
  <Reviews />     {/* server: rendered already, passed as a prop */}
</Tabs>
```

**Props that cross the boundary must be serializable:** primitives, plain objects, arrays, `Date`, `Map`, `Set`, promises and JSX. Ordinary functions and class instances can't cross. The exception is a **Server Function**, marked `'use server'`, which arrives as a reference that calls the server.

**Security points that interviewers like:**

- Every prop passed to a Client Component is visible in the page. Pass `user.name`, and not the `user` record with its password hash. The `server-only` package makes the build fail if a client file imports a server module.
- A Server Function is a public HTTP endpoint. Check authorization and validate the arguments inside it.

**Trade-offs:** no state, effects or event handlers in Server Components, a framework and bundler that support them, a server round trip for updated content, and one more thing to keep in mind about each file. They pay off on content-heavy pages with little interaction. For a highly interactive tool behind a login, most code is client code anyway and the gain is small.
