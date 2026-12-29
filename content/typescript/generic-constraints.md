---
title: "Type an event emitter so that event names and payloads must match"
tags: [typescript, design-patterns]
difficulty: medium
---

# Question

Write types for a small event emitter. `emit('login', …)` should only accept the login payload, and the handler passed to `on('login', …)` should have its argument inferred. An event with no payload should be emitted with no second argument.

# Answer

Describe all the events in one map type, make the emitter generic over that map, and make each method generic over **one key** of it.

```ts
type Handler<T> = (payload: T) => void;

class Emitter<Events extends Record<keyof Events, unknown>> {
  private handlers: { [K in keyof Events]?: Set<Handler<Events[K]>> } = {};

  on<K extends keyof Events>(event: K, handler: Handler<Events[K]>) {
    const set = (this.handlers[event] ??= new Set<Handler<Events[K]>>());
    set.add(handler);
    return () => {
      set.delete(handler);
    };
  }

  emit<K extends keyof Events>(
    event: K,
    ...args: Events[K] extends void ? [] : [payload: Events[K]]
  ) {
    this.handlers[event]?.forEach((handler) => handler(args[0] as Events[K]));
  }
}
```

```ts
interface AppEvents {
  login: { userId: string };
  logout: void;
}

const bus = new Emitter<AppEvents>();

bus.on('login', ({ userId }) => console.log(userId)); // userId: string
bus.emit('login', { userId: 'u1' });
bus.emit('logout');

bus.emit('login');             // error: expected 2 arguments
bus.emit('login', { id: 1 });  // error: wrong payload
bus.emit('logn');              // error: unknown event
```

**Why each part is there:**

- **`K extends keyof Events`** links the arguments. TypeScript infers `K` as the literal `'login'` from the first argument, then uses `Events['login']` for the second. Writing `event: keyof Events, payload: Events[keyof Events]` would accept any payload with any event.
- **`Record<keyof Events, unknown>`** as the constraint accepts an `interface`. `Record<string, unknown>` would reject one, because interfaces have no implicit index signature.
- **The conditional rest tuple** makes the second argument required or absent depending on the event.
- **`as Events[K]`** is needed because TypeScript can't resolve a conditional type while `K` is still generic. The cast is safe because the signature already restricts callers, and it stays inside the class.

`on` returns an unsubscribe function, which is convenient to return from a `useEffect`.

The general rule for generics: a type parameter should appear at least twice in a signature. If it appears once, it links nothing and can usually be replaced by its constraint.
