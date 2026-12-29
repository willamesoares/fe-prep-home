---
title: "Build a `DeepReadonly` type. What do mapped types do with modifiers and keys?"
tags: [typescript]
difficulty: hard
---

# Question

Write `DeepReadonly<T>`, which makes every nested property readonly. What should it do with arrays, functions and `Map`s? Then write a type that generates getter names from an object type.

# Answer

A mapped type loops over keys and produces a property for each one:

```ts
type MyReadonly<T> = { readonly [K in keyof T]: T[K] };
```

The recursive version has to decide what counts as a leaf:

```ts
type Primitive = string | number | boolean | bigint | symbol | null | undefined;

type DeepReadonly<T> =
  T extends Primitive | ((...args: any[]) => unknown) | Date ? T
  : T extends Map<infer K, infer V> ? ReadonlyMap<DeepReadonly<K>, DeepReadonly<V>>
  : T extends Set<infer U> ? ReadonlySet<DeepReadonly<U>>
  : { readonly [K in keyof T]: DeepReadonly<T[K]> };
```

- **Functions** are returned as they are. Mapping over one would lose its call signature.
- **`Map` and `Set`** need their readonly interfaces. Marking `set` as a readonly property only stops you replacing the method, and callers could still call it.
- **`Date`** has mutating methods and no built-in readonly version, so this type leaves it alone. Say so when you're asked.
- **Arrays and tuples** need no case of their own. A mapped type over `keyof T`, where `T` is a type parameter, maps array elements and produces a `readonly` array or tuple.

```ts
interface Cart {
  items: { sku: string; tags: string[] }[];
}

declare const cart: DeepReadonly<Cart>;
cart.items.push({ sku: 'x', tags: [] }); // error: no 'push' on a readonly array
cart.items[0].tags[0] = 'sale';          // error: readonly index signature
```

**Modifiers** can be added or removed with `+` and `-`:

```ts
type Mutable<T> = { -readonly [K in keyof T]: T[K] };
type MyRequired<T> = { [K in keyof T]-?: T[K] };
```

A mapped type written as `[K in keyof T]` is **homomorphic**, meaning it keeps the `readonly` and `?` modifiers of the original unless you change them. `Record<keyof T, X>` isn't, so it drops them.

**Key remapping** with `as` renames keys, and mapping a key to `never` removes it:

```ts
type Getters<T> = {
  [K in keyof T & string as `get${Capitalize<K>}`]: () => T[K];
};

type G = Getters<{ name: string; age: number }>;
// { getName: () => string; getAge: () => number }

type DataOnly<T> = {
  [K in keyof T as T[K] extends (...args: any[]) => unknown ? never : K]: T[K];
};
```

All of this disappears at compile time. `DeepReadonly` prevents accidental mutation in typed code, and `Object.freeze` is what you need if something must hold at runtime.
