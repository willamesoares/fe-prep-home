---
title: "Type annotation, `as`, or `satisfies`: what does each one do?"
tags: [typescript]
difficulty: medium
---

# Question

You have a config object that must match a type. What changes between writing `const x: T = …`, `const x = … as T`, and `const x = … satisfies T`?

# Answer

| | Checks the value? | Type of the variable |
|---|---|---|
| `const x: T = value` | Yes | `T` |
| `const x = value satisfies T` | Yes | Inferred from the value |
| `const x = value as T` | Only that the types overlap | `T` |

**An annotation** checks the value and then forgets the specifics:

```ts
type Route = { path: string; auth?: boolean };

const routes: Record<string, Route> = {
  home: { path: '/' },
  admin: { path: '/admin', auth: true },
};

routes.hmoe.path; // compiles, crashes at runtime: any string is a valid key
```

**`satisfies`** makes the same check and keeps the inferred type:

```ts
const routes = {
  home: { path: '/' },
  admin: { path: '/admin', auth: true },
} satisfies Record<string, Route>;

routes.hmoe;                           // error: property doesn't exist
type RouteName = keyof typeof routes;  // 'home' | 'admin'
```

**`as`** is you overruling the compiler. It only refuses when the two types have nothing in common, so it hides missing properties:

```ts
const route = {} as Route; // compiles, route.path is undefined
```

**Which one to use:**

- `satisfies` for constant objects whose exact keys or literals you want to use later: route maps, theme tokens, lookup tables.
- An annotation for function parameters, return types, and variables you will reassign, where the wider type is what you want. `let status = 'idle' satisfies Status` gives you a plain `string`, because the literal is checked and then widened as usual.
- `as` when you know something TypeScript can't, such as the element type of a `querySelector` result. For data from outside the program, validate it instead.

Add `as const` when you also want literal and readonly types. The two combine as `{ … } as const satisfies Record<string, Route>`.
