---
title: "What is variance, and why can't you pass a `(dog: Dog) => void` as a `(animal: Animal) => void`?"
tags: [typescript]
difficulty: hard
---

# Question

`Dog` extends `Animal`. Which of these assignments should be allowed, and which does TypeScript allow?

```ts
interface Animal { name: string }
interface Dog extends Animal { bark(): void }

declare let getDog: () => Dog;
declare let getAnimal: () => Animal;
declare let handleDog: (d: Dog) => void;
declare let handleAnimal: (a: Animal) => void;

getAnimal = getDog;
getDog = getAnimal;
handleAnimal = handleDog;
handleDog = handleAnimal;
```

# Answer

| Assignment | Allowed? | Why |
|---|---|---|
| `getAnimal = getDog` | Yes | Callers expect an `Animal`, and a `Dog` is one. |
| `getDog = getAnimal` | No | Callers would call `bark()` on something that may not have it. |
| `handleAnimal = handleDog` | No | Callers may pass a cat, and the function will call `bark()`. |
| `handleDog = handleAnimal` | Yes | Callers pass dogs, and the function handles any animal. |

**Variance** describes how subtyping of a type relates to subtyping of something built from it:

- **Covariant** (same direction): return types, readonly properties. `() => Dog` is a subtype of `() => Animal`.
- **Contravariant** (reversed): function parameters. `(a: Animal) => void` is a subtype of `(d: Dog) => void`.
- **Invariant** (neither direction): a type used for both reading and writing.

**Where TypeScript is deliberately loose:**

1. **Methods are bivariant.** `strictFunctionTypes`, part of `strict`, checks parameters contravariantly for function-typed properties, but not for method syntax:

```ts
interface Strict { handle: (a: Animal) => void }
interface Loose  { handle(a: Animal): void }

const s: Strict = { handle: (d: Dog) => d.bark() }; // error
const l: Loose  = { handle: (d: Dog) => d.bark() }; // allowed, can crash
```

   Prefer property syntax for callbacks in your own interfaces, so that the stricter check applies.

2. **Mutable arrays are covariant.** This compiles and is unsafe:

```ts
const dogs: Dog[] = [];
const animals: Animal[] = dogs;
animals.push({ name: 'Tom' });
dogs[0].bark(); // crashes
```

   Taking `readonly Animal[]` as a parameter removes the problem, because the function can't push.

**Where it shows up in frontend work:** a generic component such as `Select<T>` with both `value: T` and `onChange: (value: T) => void` uses `T` in both positions, so it is invariant. That's why `SelectProps<'a' | 'b'>` isn't assignable to `SelectProps<string>`: something holding the wider type could call `onChange('z')`.

You can state the intent with `in` and `out` annotations, such as `interface Producer<out T>`. TypeScript normally works variance out by itself, so these mainly document the type and catch a change that breaks it.
