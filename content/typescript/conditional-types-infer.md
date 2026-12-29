---
title: "How do conditional types and `infer` work, and why do they distribute over unions?"
tags: [typescript]
difficulty: hard
---

# Question

Implement your own `Awaited<T>` and `ReturnType<T>`. Then explain the results of these two types:

```ts
type ToArray<T> = T extends unknown ? T[] : never;

type A = ToArray<string | number>;
type B = ToArray<never>;
```

# Answer

A conditional type is a ternary on types: `T extends U ? X : Y`. Inside the `extends` clause, `infer R` declares a type variable and asks TypeScript to fill it in from the match.

```ts
type MyReturnType<T> = T extends (...args: any[]) => infer R ? R : never;

type MyAwaited<T> = T extends PromiseLike<infer V> ? MyAwaited<V> : T;

type R1 = MyReturnType<() => Promise<string>>; // Promise<string>
type R2 = MyAwaited<Promise<Promise<number>>>; // number
type R3 = MyAwaited<string>;                   // string
```

`MyAwaited` is recursive, because awaiting a promise of a promise unwraps both. The built-in version matches on the `then` method instead, so it handles any thenable.

**The two results:**

- `A` is `string[] | number[]`, and not `(string | number)[]`.
- `B` is `never`, and not `never[]`.

Both come from **distribution**. When the checked type is a bare type parameter, TypeScript applies the conditional to each member of a union separately and joins the results. `never` is the empty union, so there are no members to apply it to and the result is `never`.

Distribution is what makes filtering a union possible:

```ts
type MyExclude<T, U> = T extends U ? never : T;

type C = MyExclude<'a' | 'b' | 'c', 'a'>; // 'b' | 'c'
```

**To turn it off, wrap both sides in a tuple.** The checked type is then no longer a bare parameter:

```ts
type ToArrayAll<T> = [T] extends [unknown] ? T[] : never;
type D = ToArrayAll<string | number>; // (string | number)[]

type IsNever<T> = [T] extends [never] ? true : false;
type E = IsNever<never>; // true
```

Without the brackets, `IsNever<never>` is `never`, a common bug in type utilities.

**`infer` can carry a constraint,** which saves a nested conditional:

```ts
type FirstString<T> = T extends [infer S extends string, ...unknown[]] ? S : never;
```

**When to stop:** inside a generic function, a conditional type on an unresolved `T` stays deferred, so the implementation usually needs a cast. If two overloads or a lookup in a map type (`Events[K]`) express the same thing, they are easier to read and give better error messages.
